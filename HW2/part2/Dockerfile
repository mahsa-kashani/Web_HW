FROM golang:1.24-alpine AS build
WORKDIR /src
COPY go.mod ./
COPY *.go ./
RUN CGO_ENABLED=0 go build -o /proxy .

FROM scratch
COPY --from=build /proxy /proxy
# The proxy listens on port 8080 so root is not needed; port 80 is mapped in compose
USER 65534:65534
EXPOSE 8080
CMD ["/proxy"]