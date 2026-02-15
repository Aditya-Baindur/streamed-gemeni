# Streamed Chat with Google Gemeni and Python Flask

> Streamed Chat from Google Gemeni built with Python Flask, Docker and Google Gemeni API
> This Repo is part of a tutorial [adithinks.substack.com/p/streamed-gemeni-chat](https://open.substack.com/pub/adithinks/p/streamed-gemeni-chat)

<p align="center">
  <img src="./assets/video/demo.gif" width="800" />
</p>
<p align="center">
  <i>Flask + Gemini streaming chat (SSE) Demo</i>
</p>

## Running Locally

```bash
docker build -t myflaskapp .

# Get your api key from : https://aistudio.google.com/api-keys
docker run --rm -it \
   -p 10000:10000 \
   -e PORT=10000 \
   -e GEMINI_API_KEY="YOUR_KEY_HERE" \
      myflaskapp

```

Visit [http://localhost:10000/](http://localhost:10000)

## Deploying to render

### Deploying Automatically

<p align="center">
  <a href="https://render.com/deploy?repo=https://github.com/Aditya-Baindur/streamed-gemeni">
    <img src="https://render.com/images/deploy-to-render-button.svg" alt="Deploy to Render" />
  </a>
</p>

### Deploying Manually

Visit [https://dashboard.render.com/](https://dashboard.render.com/)

<p align="center">
<img src="./assets/images/new.png" height="200"></img>
</p>
<p align="center">
Visit New > Web Service
</p>

<p align="center">
<img src="./assets/images/withUrl.png"></img>
</p>

<p align="center">
Existing Image > Image URL
Add this link docker.io/thekillerbkill/streamed-Gemini:latest
</p>

<p align="center">
<img src="./assets/images/envVars.png"></img>
</p>

<p align="center">
Scroll down to environment variables 
Add your google Gemini key with `GEMINI_API_KEY` as name of Variable and your api key from https://aistudio.google.com/api-keys
</p>

Finally press `DEPLOY` and you are done! It will take sometime to build and you can visit your live version

> Note : Render free tier powers down after 5 - 10 minutes. That means that you will need for the server to boot back up if you are on the free tier

<p align="center">Built with <3 by Aditya</p>
