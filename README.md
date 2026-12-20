⚡ Bijli Gayi — Power-Cut Survival Assistant

«Power gone? Here's what to switch off first.
Bijli gayi? Chalo, power-cut survival plan banate hain.»

Team Innovex · AWS Winter Hacks 2026

Bijli Gayi is a mobile-first web application designed to help Indian households, families, and hostel students make smarter decisions during power cuts.

It provides AI-powered recommendations on which appliances to switch off first, how to conserve phone battery, and how to manage essential devices during an electricity outage.

---

📌 1. Project Overview

During a power cut, people often have to guess:

- Which appliance should be switched off first?
- How can we save phone battery?
- Will the Wi-Fi router continue working?
- How should we prioritise essential appliances?
- How can we manage electricity usage more efficiently?

Bijli Gayi aims to solve these problems through a simple, user-friendly application that generates practical power-cut survival plans.

🎯 Objectives

- Help users prioritise essential appliances during outages.
- Reduce unnecessary electricity consumption.
- Protect phone battery and other essential devices.
- Provide AI-generated power-cut survival recommendations.
- Estimate device backup duration where sufficient information is available.
- Make power-cut management easier for Indian households and students.

---

✨ 2. Features

⚡ Power-Cut Survival Plan

- Generates practical recommendations using AI.
- Suggests which appliances to switch off first.
- Provides power-saving tips.
- Helps users prioritise essential devices.

🔋 Battery Awareness

- Accepts current phone battery percentage.
- Considers the expected power-cut duration.
- Provides battery-saving recommendations.

🏠 Appliance Management

- Supports appliances such as:
  - Geyser
  - Fan
  - Lights
  - Air Conditioner
  - Refrigerator
  - Television
  - Laptop Charger
  - Wi-Fi Router
  - Water Pump

🤖 AI-Powered Recommendations

- Uses Amazon Bedrock Converse API.
- Generates practical suggestions based on the user's situation.
- Includes a safe fallback plan if the AI response cannot be parsed.

📊 Electricity Meter Calculator

- Calculates electricity units consumed.
- Checks remaining free units.
- Identifies whether usage exceeds the specified free-unit limit.
- Performs calculations without requiring AI.

💾 Home Setup Storage

- Saves household appliance information.
- Uses Amazon DynamoDB for backend storage.
- Saving is best-effort and does not prevent the application from returning a plan.

📱 Mobile-Friendly Interface

- Responsive interface designed for mobile and desktop.
- Simple controls and interactive appliance selection.
- User-friendly loading and error states.

🧪 Demo Mode

- Frontend can run without a backend.
- Generates simulated plans locally.
- Uses localStorage to save user setup.
- Clearly indicates Demo Mode to users.

---

🛠️ 3. Technology Stack

Component| Technology
Frontend| React 18
Build Tool| Vite 5
Styling| Tailwind CSS 3
Programming Language| JavaScript / JSX
Backend| Python 3.12
Cloud Platform| AWS
Serverless Compute| AWS Lambda
AI Service| Amazon Bedrock
AI Model| Amazon Nova Lite
Database| Amazon DynamoDB
Deployment| AWS SAM
Frontend Hosting| AWS Amplify
Local Storage| Browser localStorage
API Communication| HTTP / Fetch API

---

📁 4. Project Structure

bijli-gayi/
│
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── .env.example
│   ├── .gitignore
│   │
│   ├── public/
│   │   └── robots.txt
│   │
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── api.js
│       │
│       ├── utils/
│       │   └── storage.js
│       │
│       └── components/
│           ├── Header.jsx
│           ├── SituationForm.jsx
│           ├── ApplianceToggle.jsx
│           ├── PrioritySelect.jsx
│           ├── PlanResult.jsx
│           ├── EstimateCard.jsx
│           └── SaveSetup.jsx
│
├── backend/
│   ├── lambda_function.py
│   ├── prompts.py
│   ├── meter.py
│   ├── local_test.py
│   ├── requirements.txt
│   ├── template.yaml
│   └── README.md
│
└── README.md

---

🖥️ 5. Frontend Setup

Prerequisites

- Node.js 18 or later
- npm
- Git
- GitHub Codespaces or a local development environment

Installation

Clone the repository:

git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git

Navigate to the frontend directory:

cd YOUR_REPOSITORY/frontend

Install dependencies:

npm install

Start the development server:

npm run dev

Open the URL provided by Vite.

Usually:

http://localhost:5173

Available Scripts

npm run dev

Starts the development server.

npm run build

Builds the frontend for production.

npm run preview

Previews the production build locally.

---

🧪 6. Demo Mode

Bijli Gayi supports Demo Mode when the backend API URL is not configured.

In Demo Mode:

- No AWS credentials are required.
- No backend deployment is required.
- Plans are generated using local mock logic.
- User setup is saved in localStorage.
- The frontend remains fully interactive.

To enable Demo Mode, leave the API URL empty.

---

☁️ 7. Backend Architecture

The backend is built using Python and AWS serverless services.

Backend Workflow

1. The frontend collects power-cut information.
2. The request is sent to the backend.
3. AWS Lambda validates the incoming data.
4. Amazon Bedrock generates AI-powered recommendations for a power-cut plan.
5. Lambda processes the response and prepares a JSON result.
6. Household information may be saved to DynamoDB.
7. The backend returns the result to the frontend.

Backend Services

AWS Lambda

- Handles API requests.
- Validates user input.
- Routes requests to the appropriate operation.
- Calls Amazon Bedrock.
- Returns JSON responses.

Amazon Bedrock

- Generates AI-powered power-cut recommendations.
- Uses the Amazon Nova Lite model.
- Returns practical suggestions based on the user's situation.

Amazon DynamoDB

- Stores household setup and plan information.
- Uses the "Homes" table.
- Supports storage keyed by "home_id".

AWS SAM

- Defines and deploys the serverless infrastructure.
- Creates Lambda resources and DynamoDB configuration.
- Simplifies deployment and updates.

---

🔌 8. Backend API

The backend exposes a Lambda Function URL.

Power-Cut Plan

Method: POST

Request:

{
  "action": "plan",
  "home_id": "demo",
  "cut_hours": 4,
  "phone_battery": 30,
  "appliances": [
    "geyser",
    "router",
    "fan"
  ]
}

Example Response:

{
  "plan": [
    "Turn off the geyser first - it uses the most power.",
    "Keep the router on only if you need internet for work or calls.",
    "Use one fan in the room you are in."
  ],
  "phone_lasts_hours": 6,
  "tips": [
    "Turn on battery saver and lower screen brightness.",
    "Keep a torch handy."
  ]
}

Electricity Meter Check

Method: POST

Request:

{
  "action": "meter",
  "previous_reading": 1200,
  "current_reading": 1290,
  "free_units": 125
}

Example Response:

{
  "units_used": 90,
  "free_units_left": 35,
  "over_limit": false,
  "message": "You used 90 units. You still have 35 free units left. You are within your free limit."
}

Error Handling

The backend returns clear JSON error messages for:

- Missing required fields
- Invalid input
- Unknown actions
- Unexpected processing errors

If the AI response cannot be parsed, the Lambda function returns a safe fallback plan.

---

🔗 9. Frontend and Backend Integration

The frontend communicates with the backend through "src/api.js".

Configure the backend API URL in the frontend environment.

Create a ".env" file inside the frontend directory:

VITE_API_URL=https://YOUR_FUNCTION_URL

Restart the Vite development server after changing the environment variable.

Important Integration Note

The current frontend and backend documentation describe different API contracts.

The frontend expects:

- "POST /plan"
- "PUT /profile"
- "GET /profile?userId=..."

The backend currently exposes a single Lambda Function URL that accepts an "action" field such as "plan" or "meter" in the JSON request body.

The frontend plan request also uses fields such as "durationHours", "phoneBattery", and "priority", while the backend expects fields such as "cut_hours", "phone_battery", and "home_id".

An API adapter or corresponding changes to "src/api.js" and the backend are required before the frontend can use the live backend successfully.

The frontend's saved-home profile endpoints also need corresponding backend routes or suitable client-side storage handling.

---

🚀 10. AWS Deployment

Backend Deployment

Prerequisites:

- AWS account
- AWS SAM CLI
- Python 3.12+
- AWS credentials configured
- Amazon Bedrock model access in the Mumbai region

Navigate to the backend:

cd backend

Build the application:

sam build

Deploy:

sam deploy --guided --region ap-south-1

Suggested configuration:

Stack Name: bijli-gayi-backend
Region: ap-south-1
Parameter ModelId: amazon.nova-lite-v1:0
Allow SAM CLI IAM role creation: Yes
Save arguments to samconfig.toml: Yes

After deployment, AWS SAM provides the Lambda Function URL.

Use that URL for backend integration.

Frontend Deployment with AWS Amplify

1. Push the frontend code to GitHub.
2. Open AWS Amplify in the AWS Management Console.
3. Select Create new app.
4. Connect the GitHub repository.
5. Configure the frontend build settings.
6. Set "VITE_API_URL" if the live backend is ready.
7. Deploy the application.

For a repository with a "frontend/" directory:

version: 1
frontend:
  phases:
    preBuild:
      commands:
        - cd frontend
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: frontend/dist
    files:
      - '**/*'
  cache:
    paths:
      - frontend/node_modules/**/*

Without a configured backend URL, the deployed frontend runs in Demo Mode.

---

🔐 11. Security and Privacy

- No AWS access keys are hard-coded in the frontend.
- AWS credentials are handled through AWS configuration and Lambda IAM roles.
- No login or signup is required by the frontend.
- An anonymous user ID is generated and stored locally.
- No personal information is required to generate a basic power-cut plan.
- The backend uses DynamoDB for household data storage.
- The current Lambda Function URL configuration uses "AuthType: NONE" for easy demonstration.

For production deployment, authentication, access controls, and appropriate data protection should be added.

---

⚠️ 12. Limitations

- Battery backup estimates are approximate.
- Actual phone and Wi-Fi runtime depends on device condition, usage, battery capacity, and available backup power.
- AI-generated recommendations may vary between requests.
- Internet access is needed for live AI plan generation.
- Demo Mode uses simulated recommendations rather than live AI.
- Live frontend-backend integration requires compatible request and response formats.
- The current backend does not directly implement every frontend profile endpoint.

---

🔮 13. Future Enhancements

- Real-time power-cut notifications.
- More accurate battery and inverter runtime calculations.
- Regional electricity information.
- Hindi and other Indian language support.
- Improved household energy-management recommendations.
- Offline-first support with saved survival plans.
- Smart home integration.
- Enhanced analytics and usage history.
- Secure household profile management.

---

👥 14. Team and Credits

Project Name: Bijli Gayi
Team Name: Team Innovex
Event: AWS Winter Hacks 2026

Frontend: React, Vite, Tailwind CSS
Backend: Python, AWS Lambda, AWS SAM
AI: Amazon Bedrock, Amazon Nova Lite
Database: Amazon DynamoDB
Hosting: AWS Amplify

AI Tools Used

OpenCode with DeepSeek

Used for frontend scaffolding, UI design, React components, Tailwind styling, JavaScript logic, mock responses, API integration structure, and documentation.

---

💡 Our Vision

Bijli Gayi aims to make power cuts less stressful by helping people make smarter decisions with the electricity and battery resources available to them.

«When the power goes out, Bijli Gayi helps you stay prepared.»

⚡ Built by Team Innovex for AWS Winter Hacks 2026.
