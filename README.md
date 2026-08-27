# 🎬 CampusCast AI Pro

**The AI-Powered Smart School Broadcasting & Communication Platform**

CampusCast AI Pro is a production-ready, enterprise-grade platform for schools that enables live assembly broadcasting, school-wide announcements, emergency alerts, digital notice boards, and AI-powered communication — all running on a school's LAN network supporting 20–100+ classrooms simultaneously.

---

## 🚀 Features

### Broadcasting
- **Live Streaming** — HLS-based low-latency broadcasting (2-5 second delay)
- **Multi-Source Input** — USB Webcam, DSLR via Capture Card, RTSP/IP Camera
- **Adaptive Bitrate** — Automatic quality adjustment (360p/480p/720p/1080p)
- **Auto Recording** — Every broadcast is automatically recorded
- **Stream Health Monitoring** — Real-time FPS, bitrate, and error tracking
- **Auto Recovery** — Automatic FFmpeg restart on failures

### Communication
- **Notification Center** — Send notices, announcements, messages to classrooms
- **Emergency Alert System** — One-click fire, earthquake, lockdown alerts
- **Text Overlay System** — Text overlays, scrolling tickers, event banners
- **Digital Notice Board** — Auto-rotating notices when no broadcast is active

### AI Features
- **AI Announcement Generator** — Convert casual text to professional notices
- **Voice Announcements (TTS)** — Text-to-speech on all classroom displays
- **Live Captioning** — Real-time speech-to-text subtitles
- **Multilingual Translation** — English, Urdu, Hindi, Kashmiri support
- **Voice Assistant** — Voice command control for administrators
- **Broadcast Summary** — Auto-generated key points after broadcasts

### Security
- JWT Authentication with token refresh
- bcrypt password hashing
- Role-based access control (Super Admin, Admin, Classroom)
- Rate limiting and input validation
- Helmet security headers
- CORS protection

---

## 📋 Requirements

- **Node.js** 18+ (recommended: 20 LTS)
- **FFmpeg** (required for broadcasting)
- **Windows** 10/11 (server machine)
- **Modern browser** (Chrome/Edge recommended for smart boards)

---

## 🔧 Installation

### Step 1: Install Node.js

1. Download Node.js LTS from [nodejs.org](https://nodejs.org/)
2. Run the installer, accept defaults
3. Verify installation:
   ```bash
   node --version
   npm --version
   ```

### Step 2: Install FFmpeg

**Option A: Download from official site**
1. Go to [ffmpeg.org/download.html](https://ffmpeg.org/download.html)
2. Download the Windows build (choose "essentials" or "full")
3. Extract to `C:\ffmpeg`
4. Add `C:\ffmpeg\bin` to your System PATH:
   - Search "Environment Variables" in Windows
   - Edit System PATH → Add `C:\ffmpeg\bin`
5. Verify: `ffmpeg -version`

**Option B: Using Chocolatey**
```bash
choco install ffmpeg
```

**Option C: Using winget**
```bash
winget install Gyan.FFmpeg
```

### Step 3: Install CampusCast AI Pro

```bash
# Navigate to the project folder
cd "CampusCast AI Pro"

# Install all dependencies (root + backend + frontend)
npm run setup
```

This will:
- Install root dependencies
- Install backend dependencies
- Install frontend dependencies  
- Seed the database with default data

### Step 4: Configure Environment

Copy and edit the environment file:
```bash
copy .env.example .env
```

Key settings in `.env`:
```
PORT=3001                    # Backend server port
JWT_SECRET=your-secret-here  # Change this in production!
FFMPEG_PATH=ffmpeg           # Or full path like C:\ffmpeg\bin\ffmpeg.exe
```

---

## 🎬 First Launch

### Development Mode (recommended for setup)

```bash
npm run dev
```

This starts both backend (port 3001) and frontend (port 5173) concurrently.

### Production Mode

```bash
# Build frontend
npm run build

# Start server (serves both API and frontend)
cd backend && npm start
```

### Access the Platform

| Interface | URL |
|-----------|-----|
| **Admin Dashboard** | http://localhost:5173 (dev) or http://localhost:3001 (prod) |
| **Classroom Viewer** | http://localhost:5173/classroom |
| **API Health Check** | http://localhost:3001/api/health |

### Default Login Credentials

| Role | Username | Password |
|------|----------|----------|
| Super Admin | `admin` | `admin123` |
| Classroom 101 | `classroom_101` | `class101` |
| Classroom 102 | `classroom_102` | `class102` |

> ⚠️ **Change the admin password immediately after first login!**

---

## 📷 Camera Setup

### USB Webcam
1. Plug in USB webcam
2. Go to Broadcast Center → Click "Refresh Devices"
3. Select camera from dropdown
4. Start broadcast

### DSLR / Mirrorless Camera
1. Connect DSLR to HDMI capture card (e.g., Elgato, AVerMedia)
2. Connect capture card to USB port
3. Set camera to video/live view mode
4. Camera should appear as a video device in Broadcast Center

### RTSP / IP Camera
1. Get the RTSP URL from your IP camera (e.g., `rtsp://admin:password@192.168.1.100:554/stream`)
2. Enter the URL in the Camera Source field
3. Start broadcast

### USB / Wireless Microphone
1. Connect USB mic or wireless mic receiver
2. Device should appear in Audio Source dropdown
3. Select it before starting broadcast

---

## 📺 Smart Board Setup

### Windows Smart Board
1. Open Chrome/Edge browser on the smart board
2. Navigate to: `http://SERVER_IP:5173/classroom` (dev) or `http://SERVER_IP:3001/classroom` (prod)
3. Login with classroom credentials (e.g., `classroom_101` / `class101`)
4. The viewer will automatically go fullscreen

### Android Smart Board
1. Open Chrome browser
2. Navigate to the classroom URL
3. Login with classroom credentials
4. Tap the fullscreen button or it will auto-fullscreen
5. For kiosk mode, use Chrome's "Add to Home Screen" feature

### Auto-Start on Boot (Windows)
1. Create a shortcut to Chrome
2. Set target to: `"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk http://SERVER_IP:3001/classroom`
3. Place shortcut in: `C:\Users\[USER]\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup`

---

## 🏫 Classroom Setup

### Adding Classrooms
1. Login as Admin
2. Go to **Classrooms** page
3. Click **Add Classroom**
4. Enter classroom name, room number, building, floor
5. Credentials are automatically generated
6. Share credentials with classroom teachers

### Classroom Login
Each classroom gets auto-generated credentials:
- Username: `classroom_[room_number]` (e.g., `classroom_101`)
- Password: `class[room_number]` (e.g., `class101`)

---

## 🌐 LAN Deployment

### Server Setup
1. Install CampusCast on the server machine
2. Note the server's IP address: `ipconfig` → look for IPv4 Address
3. Start the server: `npm run dev` or `npm start`

### Firewall Configuration
Allow inbound connections on port 3001 (or your configured port):
```powershell
netsh advfirewall firewall add rule name="CampusCast" dir=in action=allow protocol=tcp localport=3001
```

### Smart Board Configuration
On each smart board, open browser and navigate to:
```
http://[SERVER_IP]:3001/classroom
```

Replace `[SERVER_IP]` with your server's actual IP (e.g., `192.168.1.100`).

---

## 🚨 Emergency Alert System

### Triggering Alerts
1. Go to **Emergency Alerts** page
2. Click one of the large alert buttons:
   - 🔥 **FIRE ALERT** — Full-screen red alert with evacuation instructions
   - 🌍 **EARTHQUAKE ALERT** — Orange alert with Drop/Cover/Hold On instructions
   - 🔒 **LOCKDOWN** — Dark red alert with lockdown procedures
   - ⚠️ **CUSTOM ALERT** — Custom message alert

### What Happens
- **ALL** connected classroom displays immediately show a **full-screen alert**
- An **alarm sound** plays on all displays
- The alert **cannot be dismissed** by classroom users
- Only an admin can deactivate the alert

### Deactivating Alerts
- Click **"Deactivate All"** in the Emergency Alerts page

---

## 🤖 AI Features

### Announcement Generator
1. Go to **Notifications** → Type a casual message
2. Click **"AI Enhance"** 
3. The message is converted to a professional school notice

### Voice Announcements
1. Write your message in Notifications
2. Click **"Voice Announce"**
3. All classroom displays will play the message via text-to-speech

### Live Captioning
- Captions are generated via the browser's Web Speech API
- During broadcasts, captions appear as subtitles on classroom displays

### Translation
- Supports English, Urdu, Hindi, and Kashmiri
- Uses built-in dictionary for common school vocabulary

---

## 🔍 Troubleshooting

### FFmpeg not found
```
⚠️ FFmpeg not found
```
**Solution:** Ensure FFmpeg is installed and in your PATH, or set `FFMPEG_PATH` in `.env` to the full path.

### No camera devices detected
- Ensure the camera is properly connected via USB
- On Windows, check Device Manager for the camera
- Click "Refresh Devices" in Broadcast Center
- For DSLR: ensure the capture card drivers are installed

### Stream not playing on classroom displays
- Check if the server IP is accessible from the classroom network
- Ensure port 3001 is not blocked by firewall
- Verify the stream URL in browser: `http://SERVER_IP:3001/streams/live/master.m3u8`

### Classroom shows "Disconnected"
- Check network connectivity between server and smart board
- The viewer will automatically reconnect when connection is restored
- Refresh the browser page if reconnection fails

### High latency (>5 seconds)
- Reduce resolution to 720p or 480p
- Reduce bitrate to 1200k or 600k
- Enable "Low Latency Mode" in Settings
- Ensure the server machine has sufficient CPU for encoding

---

## 📁 Project Structure

```
CampusCast AI Pro/
├── package.json              # Root workspace
├── .env                      # Environment configuration
├── README.md                 # This file
├── backend/
│   ├── server.js             # Express + Socket.IO entry point
│   ├── config/               # Configuration
│   ├── database/             # Schema, migrations, seeder
│   ├── middleware/            # Auth, rate limiting, validation
│   ├── controllers/          # Request handlers
│   ├── routes/               # API routes
│   ├── services/             # Business logic
│   ├── utils/                # Utilities
│   └── storage/              # Streams, recordings, uploads
└── frontend/
    ├── index.html            # Entry HTML
    ├── vite.config.js        # Vite configuration
    ├── tailwind.config.js    # Tailwind CSS theme
    └── src/
        ├── App.jsx           # Router + providers
        ├── context/          # Auth + Socket contexts
        ├── api/              # Axios + endpoint definitions
        ├── components/       # Reusable components
        ├── pages/            # Admin + Classroom pages
        └── utils/            # Constants + helpers
```

---

## 📄 License

MIT License — Built for schools worldwide.

---

**CampusCast AI Pro v1.0** — Making school communication smarter, faster, and safer. 🎬
