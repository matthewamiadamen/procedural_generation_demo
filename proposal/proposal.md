# School of Computing
# CSC1049 Year 3 Project Proposal Form

**SECTION A**

**Project Title:** Assisted Paired Language Learning

| Student | ID Number |
| - | - |
| Matthew Amiadamen | 22505553 |
| Jonathan Groult | 23411326 |

**Staff Member Consulted:** N/A 

# Project Description

For our project, we propose to create an interactive web-based platform designed to help people practice new languages through real-time, AI-assisted video conversations. The concept combines our shared interests in language learning, natural language processing, and AI/ML to produce a practical and engaging application that supports immersive, conversational learning.

The platform will connect two users who are learning each other’s languages. Ideally, each participant will be fluent in the other participant’s target language — for example, a French user learning Spanish will be paired with a Spanish user learning French. Once matched, users will join a live video chat where the system uses real-time transcription and translation APIs to generate captions and live translations of the conversation. This ensures accessibility while promoting listening comprehension, vocabulary development, and pronunciation awareness.

However, the goal is not simply to translate everything automatically, but to foster genuine language use. To achieve this, the full translation will be hidden by default. If a user becomes stuck, a lightweight LLM will provide suggestions, such as useful phrases, vocabulary, or conversation prompts, to help keep the dialogue flowing naturally. After a set interval, the system will prompt users to switch languages so that both participants have a fair chance at learning.

To enhance engagement and motivation, we plan to introduce gamified elements. For example, users may receive conversational challenges or specific questions to answer in their target language, encouraging meaningful interaction and sustained language practice.

# Division of Work

**Matthew:**
* Develop and integrate the video conferencing functionality using Agora
* Build and design the frontend interface using React
* Manage user flow (joining, connecting, and ending meetings)
* Implement UI/UX features to ensure an intuitive and responsive experience
* Assist with frontend integration of live captions and translations

**Jonathan:**
* Develop backend functionality using FastAPI
* Integrate OpenAI Whisper for real-time transcription
* Implement Google Translate API for live translation
* Build and fine-tune the AI language assistant (using a lightweight LLM)
* Manage API communication between frontend and backend services
* Handle backend optimization and deployment configuration

Both of us will collaborate on testing, debugging, and documentation to ensure seamless integration of all features.

# Programming languages

* JavaScript / TypeScript (for React frontend)
* Python (for backend AI components and FastAPI server)
* HTML / CSS (for web design and structure)

# Programming tools

* Frontend: React, HTML, CSS, JavaScript/TypeScript, TailwindCSS
* Backend: FastAPI
* APIs / Libraries: Agora (video conferencing), OpenAI Whisper (speech-to-text), Google Translate API (translation), Hugging Face (for LLM)
* Database/Cache: PostgreSQL, Redis

# Learning Challenges

* How live transcription and translation systems like OpenAI Whisper and the Google Translate API work
* How to integrate the Agora video conferencing API with React
* How to use an LLM in Python
* Managing real-time data flow between frontend and backend
* Deployment methods for full-stack web applications

# Hardware / software platform

**Hardware:** Standard PCs or laptops with microphone and webcam capabilities.

**Software Platform:** Development and testing on Windows/Linux systems; deployment on a cloud platform (e.g., AWS or Redbrick’s servers).

# Special hardware / software requirements

N/A
