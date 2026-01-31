# Real-Time Collaborative Canvas

A real-time, multi-user drawing application built with **React**, **TypeScript**, **Node.js**, and **Socket.io**.

## Features

- **Real-Time Collaboration**: See other users' drawings instantly.
- **Ghost Cursors**: Track other users' mouse movements in real-time.
- **Global History**:
  - **Undo**: Removes the last stroke from the shared canvas.
  - **Redo**: Replays the last undone stroke.
- **Tools**:
  - **Color Picker**: Choose any color for your brush.
  - **Stroke Width**: Adjustable brush sizes.
- **Responsive Canvas**: Resizing the window preserves the drawing data using history replay.
- **Aesthetic UI**: Modern Glassmorphism design with a dynamic background.

## Tech Stack

- **Client**: React, Vite, TypeScript, HTML5 Canvas API
- **Server**: Node.js, Express, Socket.io
- **Styling**: Native CSS (Variables, Flexbox, Backdrop Filter)

## getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm

### Installation

1.  **Clone the repository**
    ```bash
    git clone <repository-url>
    cd collaborative-canvas
    ```

2.  **Install Dependencies**
    ```bash
    # Install server dependencies
    cd server
    npm install

    # Install client dependencies
    cd ../client
    npm install
    ```

### Running the Application

You need to run both the server and the client terminals.

1.  **Start the Server**
    ```bash
    cd server
    npm run dev
    ```
    Runs on `http://localhost:3001`

2.  **Start the Client**
    ```bash
    cd client
    npm run dev
    ```
    Runs on `http://localhost:5173`

3.  **Open in Browser**
    Visit `http://localhost:5173`. Open multiple tabs to test collaboration.

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for details on the data flow and protocol.
