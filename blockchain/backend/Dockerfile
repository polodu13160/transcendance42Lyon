FROM rust:slim-bookworm AS builder
WORKDIR /app
RUN apt-get update && apt-get install -y \
build-essential \
cmake \
pkg-config \
libssl-dev \
&& rm -rf /var/lib/apt/lists/*
COPY Cargo.toml .
COPY Cargo.lock .
COPY src ./src
RUN touch src/main.rs && cargo build --release
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=builder /app/target/release/backend_blockchain /usr/local/bin/backend_blockchain
EXPOSE 4242
CMD ["backend_blockchain"]
