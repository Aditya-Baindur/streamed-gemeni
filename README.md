# Streamed Chat with Google Gemeni and Python Flask

## Running Locally

```bash
docker build -t myflaskapp .
docker run --rm -it -p 10000:10000 -e PORT=10000 myflaskapp
```

## Deploying to render


```bash
    docker run --rm -it \
        -p 10000:10000 \
        -e PORT=10000 \
        -e GEMINI_API_KEY="YOUR_KEY_HERE" \
        myflaskapp

```