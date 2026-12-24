FROM rust:1-alpine AS build
WORKDIR /app
COPY . .
RUN cargo build --release --locked && mkdir /data

FROM scratch
COPY --from=build /app/target/release/buordulu-telegram /
COPY --from=build --chown=1000:1000 /data /data
USER 1000:1000
ENV STATE_FILE=/data/post
VOLUME /data
EXPOSE 8080
CMD ["/buordulu-telegram"]
