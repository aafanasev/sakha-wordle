use std::fs::{self, OpenOptions};
use std::{io, path::PathBuf};

use time::{Date, format_description::well_known::Iso8601};

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Post {
    pub date: Date,
    pub id: i64,
}

/// A file with the latest post, such as `2026-12-24 12`.
pub struct Store {
    path: PathBuf,
}

impl Store {
    /// Fails if the file can't be written, before anything is posted.
    pub fn open(path: impl Into<PathBuf>) -> io::Result<Self> {
        let path = path.into();
        OpenOptions::new().create(true).append(true).open(&path)?;
        Ok(Self { path })
    }

    pub fn load(&self) -> Result<Option<Post>, String> {
        let text = fs::read_to_string(&self.path).map_err(|error| error.to_string())?;
        if text.is_empty() {
            return Ok(None);
        }
        parse(text.trim())
            .map(Some)
            .ok_or(format!("{} isn't a saved post", self.path.display()))
    }

    pub fn save(&self, post: Post) -> io::Result<()> {
        fs::write(&self.path, format!("{} {}\n", post.date, post.id))
    }
}

fn parse(text: &str) -> Option<Post> {
    let (date, id) = text.split_once(' ')?;
    Some(Post {
        date: Date::parse(date, &Iso8601::DATE).ok()?,
        id: id.parse().ok()?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use time::macros::date;

    #[test]
    fn keeps_the_latest_post() {
        let path = std::env::temp_dir().join(format!("buordulu-{}", std::process::id()));
        let store = Store::open(&path).unwrap();
        assert_eq!(store.load(), Ok(None));

        let post = Post {
            date: date!(2026 - 12 - 24),
            id: 12,
        };
        store.save(post).unwrap();
        assert_eq!(Store::open(&path).unwrap().load(), Ok(Some(post)));

        fs::write(&path, "nonsense").unwrap();
        assert!(store.load().is_err());
        fs::remove_file(path).unwrap();
    }
}
