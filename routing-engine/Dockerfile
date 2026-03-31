FROM golang:1.23-alpine AS build

WORKDIR /src

COPY go.mod ./
RUN go mod download

COPY *.go ./
RUN CGO_ENABLED=0 go build -o /out/routing-engine -trimpath .

FROM alpine:3.20
RUN apk add --no-cache ca-certificates
COPY --from=build /out/routing-engine /usr/local/bin/routing-engine

EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/routing-engine"]
