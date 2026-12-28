# TBFL – True Baseball Fans League

A fan who missed a game can follow a favorite player, watch the decisive clip, listen to a recap or read it in English, Spanish or Japanese. Our [Google Cloud x MLB Hackathon entry](https://devpost.com/software/tbfl-true-baseball-fans-league) starts with game events from MLB's GUMBO feed.

## Architecture

The diagram shows the intended cloud deployment. You can exercise the feed scripts independently of the deployed services.

~~~mermaid
flowchart LR
  Expo --> Gateway[API Gateway] --> API[Express on Cloud Run]
  API --> Spanner[Cloud Spanner: users and preferences]
  API --> Cache[Memorystore / Redis]
  MLB[MLB GUMBO] --> Ingest[Game events] --> Bus[Pub/Sub]
  Bus --> Eventarc --> Tasks[Cloud Tasks] --> Worker[Cloud Run workers]
  Worker --> Video[Video Intelligence]
  Worker --> Translation --> Speech[Text-to-Speech]
  Worker --> Storage[Cloud Storage and CDN]
  Worker --> Firestore[Firestore: events and summaries]
  API --> Firestore
  Build[Cloud Build] -. deploy .-> API
~~~

## Running the components

- **backend/** — Copy .env.example to .env locally. Configure a development Redis instance, the service port and access to your own Google Cloud resources. Run npm ci, npm run build and npm run dev. Run npm test to check game event pagination and publication. The tests mock Firestore and Pub/Sub and run without cloud credentials.
- **mobile/** — Run npm ci, configure the API endpoint using .env.example and run npm start. Open the Expo QR code on a phone that can reach the API.
- **data-tests/** — In a Python virtual environment run python -m pip install requests, then python mlb_api_tests.py. Inspect mlb_api_results/ for game states, timestamps, rosters and schedules. These scripts make live requests.

## Team

Hugo Trujillo led backend and cloud engineering. Teammates: Adrián Rocha, Uriel Contreras, José Miguel Soto.

