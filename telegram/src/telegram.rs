use std::time::Duration;

use kistelen::Secret;
use serde::{Deserialize, Serialize};
use time::{Date, macros::format_description};
use ureq::Agent;

const API: &str = "https://api.telegram.org";
const GAME_URL: &str = "https://wordle.afanasev.net/?utm_source=telegram";

#[derive(Secret)]
pub struct Telegram {
    api: String,
    channel: String,
    #[secret]
    token: String,
}

#[derive(Serialize)]
struct Request<'a> {
    chat_id: &'a str,
    text: String,
}

#[derive(Deserialize)]
struct Answer {
    result: Option<Message>,
    description: Option<String>,
}

#[derive(Deserialize)]
struct Message {
    message_id: i64,
}

impl Telegram {
    /// `channel` is the channel's public name, such as `@buordulu`.
    pub fn new(channel: String, token: String) -> Self {
        Self {
            api: API.to_string(),
            channel,
            token,
        }
    }

    pub fn channel_url(&self) -> String {
        format!("https://t.me/{}", self.channel.trim_start_matches('@'))
    }

    /// Posts the day's message and returns its number in the channel.
    pub fn send(&self, date: Date) -> Result<i64, String> {
        // The address holds the token, and an error can quote the address.
        self.request(date)
            .map_err(|error| error.replace(&self.token, "■■■"))
    }

    fn request(&self, date: Date) -> Result<i64, String> {
        let agent: Agent = Agent::config_builder()
            .timeout_global(Some(Duration::from_secs(30)))
            .http_status_as_error(false)
            .build()
            .into();
        let answer: Answer = agent
            .post(format!("{}/bot{}/sendMessage", self.api, self.token))
            .send_json(Request {
                chat_id: &self.channel,
                text: text(date),
            })
            .and_then(|mut response| response.body_mut().read_json())
            .map_err(|error| error.to_string())?;
        match answer.result {
            Some(message) => Ok(message.message_id),
            None => Err(answer.description.unwrap_or("no description".to_string())),
        }
    }
}

fn text(date: Date) -> String {
    let date = date
        .format(format_description!("[day].[month].[year]"))
        .expect("a date has a day, a month and a year");
    format!("Буордулу {date}\n{GAME_URL}")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::thread;
    use time::macros::date;
    use tiny_http::{Response, Server};

    const TOKEN: &str = "123:very-secret";

    fn telegram(api: String) -> Telegram {
        Telegram {
            api,
            channel: "@buordulu".to_string(),
            token: TOKEN.to_string(),
        }
    }

    /// Sends a post to a fake Telegram and returns the result with the request.
    fn send(status: u16, answer: &'static str) -> (Result<i64, String>, String, String) {
        let server = Server::http("127.0.0.1:0").unwrap();
        let api = format!("http://{}", server.server_addr());
        let requests = thread::spawn(move || {
            let mut request = server.recv().unwrap();
            let mut body = String::new();
            request.as_reader().read_to_string(&mut body).unwrap();
            let url = request.url().to_string();
            request
                .respond(Response::from_string(answer).with_status_code(status))
                .unwrap();
            (url, body)
        });
        let result = telegram(api).send(date!(2026 - 12 - 05));
        let (url, body) = requests.join().unwrap();
        (result, url, body)
    }

    #[test]
    fn posts_the_date_and_the_link() {
        let (result, url, body) = send(200, r#"{"ok":true,"result":{"message_id":12}}"#);
        assert_eq!(result, Ok(12));
        assert_eq!(url, format!("/bot{TOKEN}/sendMessage"));
        let body: serde_json::Value = serde_json::from_str(&body).unwrap();
        assert_eq!(
            body,
            serde_json::json!({
                "chat_id": "@buordulu",
                "text": "Буордулу 05.12.2026\nhttps://wordle.afanasev.net/?utm_source=telegram",
            })
        );
    }

    #[test]
    fn reports_why_telegram_refused() {
        let (result, ..) = send(403, r#"{"ok":false,"description":"Forbidden"}"#);
        assert_eq!(result, Err("Forbidden".to_string()));
    }

    #[test]
    fn keeps_the_token_out_of_output() {
        assert!(!format!("{:?}", telegram(API.to_string())).contains(TOKEN));
        for api in ["http://127.0.0.1:1", "not a url", "ftp://127.0.0.1"] {
            let error = telegram(api.to_string())
                .send(date!(2026 - 12 - 05))
                .unwrap_err();
            assert!(!error.contains(TOKEN), "{error}");
        }
    }
}
