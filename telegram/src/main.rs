//! Posts the day's link to the game to its Telegram channel at 08:00 in
//! Yakutsk, and redirects every request to that post.

mod post;
mod telegram;

use std::sync::{Mutex, PoisonError};
use std::time::Duration;
use std::{env, error::Error, thread};

use post::{Post, Store};
use telegram::Telegram;
use time::{Date, OffsetDateTime, UtcOffset, macros::offset};
use tiny_http::{Header, Response, Server};

const YAKUTSK: UtcOffset = offset!(+9);
const POST_HOUR: u8 = 8;
const CHECK_EVERY: Duration = Duration::from_secs(10);
const RETRY_AFTER: Duration = Duration::from_secs(5 * 60);

fn main() -> Result<(), Box<dyn Error>> {
    let telegram = Telegram::new(var("TELEGRAM_CHANNEL")?, var("TELEGRAM_BOT_TOKEN")?);
    let store = Store::open(var("STATE_FILE")?)?;
    let latest = Mutex::new(store.load()?);
    let server = Server::http("0.0.0.0:8080").map_err(|error| error.to_string())?;
    println!("Started with {telegram:?}");

    thread::scope(|scope| {
        scope.spawn(|| post_daily(&telegram, &store, &latest));
        serve(&server, &telegram, &latest);
    });
    Ok(())
}

fn var(name: &str) -> Result<String, String> {
    env::var(name)
        .ok()
        .filter(|value| !value.is_empty())
        .ok_or(format!("{name} must be set"))
}

fn now() -> OffsetDateTime {
    OffsetDateTime::now_utc().to_offset(YAKUTSK)
}

fn post_daily(telegram: &Telegram, store: &Store, latest: &Mutex<Option<Post>>) {
    let started = now();
    let mut last_day = lock(latest).map(|post| post.date);
    loop {
        let now = now();
        if !is_due(now, last_day, started) {
            thread::sleep(CHECK_EVERY);
            continue;
        }
        match telegram.send(now.date()) {
            Ok(id) => {
                let post = Post {
                    date: now.date(),
                    id,
                };
                last_day = Some(post.date);
                *lock(latest) = Some(post);
                println!("Posted {post:?}");
                if let Err(error) = store.save(post) {
                    eprintln!("Couldn't save the post: {error}");
                }
            }
            Err(error) => {
                eprintln!("Couldn't post: {error}");
                thread::sleep(RETRY_AFTER);
            }
        }
    }
}

/// After a restart the day's post is caught up on, but a service that has never
/// posted waits for its first 08:00.
fn is_due(now: OffsetDateTime, last_day: Option<Date>, started: OffsetDateTime) -> bool {
    let first_start_too_late =
        last_day.is_none() && started.date() == now.date() && started.hour() >= POST_HOUR;
    now.hour() >= POST_HOUR && last_day != Some(now.date()) && !first_start_too_late
}

fn serve(server: &Server, telegram: &Telegram, latest: &Mutex<Option<Post>>) {
    for request in server.incoming_requests() {
        let url = target(&telegram.channel_url(), *lock(latest), now().date());
        let response = Response::empty(302)
            .with_header(header("Location", &url))
            .with_header(header("Cache-Control", "no-store"));
        // Fails when the visitor has already gone.
        let _ = request.respond(response);
    }
}

fn target(channel_url: &str, latest: Option<Post>, today: Date) -> String {
    match latest {
        Some(post) if post.date == today => format!("{channel_url}/{}", post.id),
        _ => channel_url.to_string(),
    }
}

fn header(name: &str, value: &str) -> Header {
    Header::from_bytes(name, value).expect("the header is ASCII")
}

fn lock(latest: &Mutex<Option<Post>>) -> std::sync::MutexGuard<'_, Option<Post>> {
    latest.lock().unwrap_or_else(PoisonError::into_inner)
}

#[cfg(test)]
mod tests {
    use super::*;
    use time::macros::{date, datetime};

    const URL: &str = "https://t.me/buordulu";

    #[test]
    fn posts_once_a_day_from_eight() {
        let started = datetime!(2026-12-24 15:00 +9);
        let yesterday = Some(date!(2026 - 12 - 24));
        assert!(!is_due(datetime!(2026-12-25 07:59 +9), yesterday, started));
        assert!(is_due(datetime!(2026-12-25 08:00 +9), yesterday, started));
        assert!(!is_due(
            datetime!(2026-12-25 08:01 +9),
            Some(date!(2026 - 12 - 25)),
            started
        ));
    }

    #[test]
    fn catches_up_after_a_restart() {
        let started = datetime!(2026-12-25 11:00 +9);
        assert!(is_due(started, Some(date!(2026 - 12 - 24)), started));
    }

    #[test]
    fn first_start_waits_for_eight() {
        let late = datetime!(2026-12-24 18:00 +9);
        assert!(!is_due(late, None, late));
        assert!(is_due(datetime!(2026-12-25 08:00 +9), None, late));

        let early = datetime!(2026-12-24 07:00 +9);
        assert!(is_due(datetime!(2026-12-24 08:00 +9), None, early));
    }

    #[test]
    fn redirects_to_the_post_on_its_day_only() {
        let post = Some(Post {
            date: date!(2026 - 12 - 24),
            id: 12,
        });
        assert_eq!(
            target(URL, post, date!(2026 - 12 - 24)),
            "https://t.me/buordulu/12"
        );
        assert_eq!(target(URL, post, date!(2026 - 12 - 25)), URL);
        assert_eq!(target(URL, None, date!(2026 - 12 - 24)), URL);
    }
}
