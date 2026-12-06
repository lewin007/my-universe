/* MY UNIVERSE — portfolio knowledge base.
   Source of truth: AZIZ MASTER PROFILE.docx, the CV, the project presentations and the certificate PDFs.
   Edit this file to update content; the 3D universe and the classic view both read from it. */

window.PROFILE = {
  name: "Mohamed Aziz Allegue",
  pilot: "Captain Azi",
  title: "IoT & Embedded Systems Engineer",
  headline: "IoT & Embedded Systems Engineer · AI · Computer Vision · Cloud · Robotics · Creative Technology",
  tagline: "I build technology that connects worlds.",
  location: "Tunisia",
  summary: [
    "I'm Mohamed Aziz Allegue, an IoT and Embedded Systems Engineer interested in building intelligent technologies that connect hardware, software and cloud systems.",
    "My work includes real-time energy monitoring, AI-powered document processing, machine-learning applications and connected-device projects that address practical problems.",
    "Beyond engineering, I'm into entrepreneurship, creative technology, game development and storytelling. I like taking unusual ideas and turning them into real experiences."
  ],
  links: {
    email: "mohamedazizallegue@icloud.com",
    github: "https://github.com/lewin007",
    linkedin: "https://www.linkedin.com/in/mohamed-aziz-allegue/",
    instagram: "https://www.instagram.com/med_aziz_007/",
    devInstagram: "https://www.instagram.com/the_tunisian_developper/"
  }
};

/* status: completed | academic | hackathon | concept */
window.PROJECTS = [
  {
    id: "energy", flagship: true, status: "completed", statusLabel: "Final-year project",
    title: "Hybrid IoT Energy Management System",
    org: "CIPEM, Tunis", period: "Feb 2025 – Jun 2025", role: "IoT & Embedded Systems Engineer (project lead)",
    tagline: "Connecting physical energy infrastructure to intelligent monitoring and automation through embedded systems, edge computing and secure communication.",
    problem: "Homes and industrial sites rarely see their electrical consumption in real time, so waste and abnormal loads go unnoticed until the bill arrives.",
    objective: "Build a monitoring system that measures consumption live, works with or without Wi-Fi, and supports automated, intelligent energy management.",
    contribution: [
      "Developed the embedded monitoring unit with an ESP32 and a PZEM-004T energy sensor.",
      "Integrated both Wi-Fi and GPRS connectivity for home and industrial deployments.",
      "Built a real-time Node-RED dashboard on a Raspberry Pi 4.",
      "Implemented anomaly detection and automation rules.",
      "Used MQTT between components, secured with TLS, and SQLite for local storage.",
      "Wrote the C++ firmware for the A9G GSM/GPRS/GPS module, including relay control and home-control code."
    ],
    tech: ["ESP32", "PZEM-004T", "A9G GSM/GPS", "C++", "Relay control", "Raspberry Pi 4", "Node-RED", "MQTT", "TLS", "SQLite", "Wi-Fi", "GPRS"],
    links: [["Firmware code", "https://github.com/lewin007/PFE_project_codes"]],
    results: [["±3%", "measurement accuracy"], ["9.2%", "energy savings"], ["4 s", "GPRS latency"]],
    resultsNote: "Figures as reported in the project results.",
    diagram: "energy", icon: "⚡",
    images: [],
    planets: ["project9", "orbital"]
  },
  {
    id: "chkoun", status: "experiment", statusLabel: "Open source · Live demo",
    title: "Chkoun Rbe7? — Computer-Vision Chkobba Referee",
    org: "Personal project · GitHub", period: "2026", role: "Creator",
    tagline: "Put a camera over the café table: it reads every card, counts the points, spots every chkobba — and roasts the loser in Tounsi.",
    problem: "Chkobba games in Tunisian cafés end in arguments over who really won: karta, dinari, 7aya, bermila and every chkobba are counted from memory.",
    objective: "A referee that watches the table through any webcam or phone, follows every move and keeps the score — with no AI training, GPU or dataset needed.",
    contribution: [
      "Card recognition that learns your own deck in about 3 minutes (works with worn café cards and any print).",
      "Game engine that follows each move, counts karta, dinari, 7aya and bermila, and detects every chkobba.",
      "Trash talk in Tounsi for the loser, with optional text-to-speech.",
      "Python desktop version plus a self-contained browser version (~100 KB, no libraries, nothing uploaded) that runs on a phone.",
      "Check mode with colour-coded confidence labels, undo, and engine tests."
    ],
    tech: ["Python", "Computer Vision", "JavaScript", "Webcam / phone camera", "Game logic"],
    links: [["Play live demo", "https://lewin007.github.io/chkoun-rbe7/"], ["Code & README", "https://github.com/lewin007/chkoun-rbe7"]],
    images: [],
    remoteImages: [["https://lewin007.github.io/chkoun-rbe7/demo.gif", "The referee following a real game"], ["https://lewin007.github.io/chkoun-rbe7/check.png", "Check mode: every card gets a confidence label"]],
    icon: "🃏", planets: ["project9", "nebula"]
  },
  {
    id: "aisa", status: "completed", statusLabel: "Internship",
    title: "AISA — AI Accounting Assistant",
    org: "Services Administratifs, Soliman", period: "Jul 2023 – Aug 2023", role: "AI Developer",
    tagline: "Turning unstructured financial documents into organized, actionable information through OCR and machine learning.",
    problem: "Accounting work involves a lot of manual reading, typing and sorting of invoices and financial documents.",
    objective: "Automate extraction and categorization of financial documents, and surface the results in a reporting dashboard.",
    contribution: [
      "Implemented OCR-based extraction of financial documents with Tesseract.",
      "Used PyTorch machine-learning models to categorize documents.",
      "Delivered a reporting dashboard with anomaly detection and task automation."
    ],
    tech: ["Python", "Tesseract OCR", "PyTorch", "Machine Learning", "Dashboard"],
    diagram: "aisa", icon: "🧾",
    images: [],
    planets: ["project9", "nebula"]
  },
  {
    id: "olive", status: "academic", statusLabel: "Research · Accepted at IAMM 2024",
    title: "OliveVision — AI for Healthier Olive Trees",
    org: "University project · supervised by Mr Kamel Smiri", period: "2024", role: "Developer & presenter",
    tagline: "Early detection of olive tree diseases to protect one of Tunisia's most important crops.",
    problem: "Olive tree diseases cut yields and oil quality; farmers often detect them too late. Olive oil is central to Tunisia's economy, exports and culture.",
    objective: "An AI-powered early-detection system that captures leaf images in the field, classifies disease, and alerts the farmer.",
    contribution: [
      "Designed the capture-to-alert pipeline: ESP32-CAM captures images and uploads them to AWS S3.",
      "Image classification on AWS SageMaker, with AWS Lambda processing the results.",
      "Notifications through AWS SNS to a Flutter mobile app.",
      "Presented the work at the IAMM 2024 international conference (Hammamet)."
    ],
    tech: ["ESP32-CAM", "AWS IoT", "AWS S3", "SageMaker", "Lambda", "SNS", "Flutter", "Computer Vision"],
    images: [
      ["olive-grove.jpg", "Tunisian olive grove — the problem space"],
      ["olive-esp32cam.jpg", "ESP32-CAM capture prototype"],
      ["olive-workflow.jpg", "Image capture and processing workflow"],
      ["olive-pipeline.jpg", "Cloud pipeline: S3 → SageMaker → Lambda → SNS → app"],
      ["olive-app.jpg", "Mobile app concept"]
    ],
    planets: ["project9", "nebula"]
  },
  {
    id: "phoenix", status: "hackathon", statusLabel: "Hackathon · Hackflow 2024",
    title: "Phoenix — From Waste to Wonder",
    org: "AI Hackflow West World Edition · Club Deepflow · Team ANOBIS AI", period: "Oct 2024", role: "Team member (with Ons Loukil)",
    tagline: "An ML-powered autonomous waste-management system: smart bins, classification and robots that collect.",
    problem: "Tunisia faces a growing waste-management crisis, with overflowing landfills and very little sorting.",
    objective: "Sort waste automatically with computer vision and coordinate collection with sensor-equipped bins and autonomous robots.",
    contribution: [
      "ESP32-CAM captures waste images, stored on AWS S3.",
      "AWS Lambda sends images to SageMaker for classification (plastic, metal, organic, paper).",
      "Ultrasonic sensors monitor bin fill level; AWS IoT Core receives the data.",
      "An autonomous robot collects full bins; analytics optimize routes."
    ],
    tech: ["Machine Learning", "ESP32-CAM", "AWS IoT Core", "SageMaker", "Lambda", "Ultrasonic sensors", "Robotics"],
    images: [
      ["phoenix-logo.jpg", "Phoenix identity"],
      ["phoenix-arch.jpg", "Technical architecture"],
      ["phoenix-sorting.jpg", "Automated waste sorting process"],
      ["phoenix-concept.jpg", "Concept illustration"]
    ],
    planets: ["project9", "orbital", "nebula"]
  },
  {
    id: "home", status: "academic", statusLabel: "Academic project",
    title: "Smart IoT Home Automation",
    org: "University project · with Med Wajih Bhr", period: "", role: "Co-developer",
    tagline: "Control your door and lights with voice commands, an app and IoT integration.",
    problem: "Simple home functions like doors and lights still need manual control and offer no remote feedback.",
    objective: "Voice- and app-controlled door and lighting with real-time feedback and a secure fallback.",
    contribution: [
      "ESP32 drives a servo-motor door and LED lighting.",
      "Voice commands via Google Assistant → IFTTT → Adafruit IO feed → ESP32.",
      "Encrypted MQTT, command validation and a local Bluetooth fallback mode.",
      "Real-time status feedback to the dashboard."
    ],
    tech: ["ESP32", "MQTT", "Adafruit IO", "IFTTT", "Google Assistant", "Bluetooth", "Servo"],
    images: [
      ["home-overview.jpg", "System overview"],
      ["home-circuit.jpg", "Circuit prototype"],
      ["home-door.jpg", "Voice door-control sequence"],
      ["home-esp32.jpg", "ESP32 microcontroller"]
    ],
    planets: ["project9", "orbital"]
  },
  {
    id: "gas", status: "academic", statusLabel: "Academic project",
    title: "Smart Gas Sensor",
    org: "University project", period: "", role: "Developer",
    tagline: "A gas-leak detector that alerts before an incident happens — for homes, cafés, restaurants and industry.",
    problem: "Gas leaks cause fires and explosions in homes and businesses, often with no early warning.",
    objective: "Detect gas reliably with a dedicated sensor and alert people immediately.",
    contribution: [
      "Designed the circuit with an Arduino, MQ-4 gas sensor, LCD display, keypad, buzzer and LEDs.",
      "Simulated the system in Tinkercad and documented it with flow and use-case diagrams.",
      "Programmed the firmware in C with the Arduino IDE."
    ],
    tech: ["Arduino", "MQ-4", "C", "Tinkercad", "LCD", "Sensors"],
    images: [
      ["gas-circuit.jpg", "Circuit design in Tinkercad"],
      ["gas-mq4.jpg", "MQ-4 gas sensor"],
      ["gas-flow.jpg", "Detection logic flowchart"]
    ],
    planets: ["project9", "orbital"]
  },
  {
    id: "bins", status: "academic", statusLabel: "Academic project",
    title: "Lady Bag — Smart Waste Bins",
    org: "University project · with Aziz Ben Salem", period: "", role: "Co-developer",
    tagline: "Turning ordinary bins into smart bins that report how full they are.",
    problem: "Collection runs happen on fixed schedules, so some bins overflow while trucks visit empty ones.",
    objective: "Monitor bin levels in real time, alert cleaning agents when a bin is full, and help citizens find the right bin.",
    contribution: [
      "Ultrasonic-sensor prototype measuring bin fill level.",
      "Specified functional and non-functional requirements and the actors.",
      "Designed the UML use-case, class and sequence diagrams.",
      "Built and tested the prototype circuit."
    ],
    tech: ["Arduino", "Ultrasonic sensor", "UML", "IoT"],
    images: [
      ["bins-circuit.jpg", "Prototype circuit"],
      ["bins-routes.jpg", "Smart collection concept"],
      ["bins-class.jpg", "Class diagram"]
    ],
    planets: ["project9", "orbital"]
  },
  {
    id: "swafy", status: "hackathon", statusLabel: "Hackathon · Swafython 2024",
    title: "Swafy — Redefining Campus Connections",
    org: "Swafython 2024 · Team TuniRisers", period: "2024", role: "Team member (with Oussema Cherif, Rawen Soltani)",
    tagline: "A student club discovery platform designed to improve student engagement.",
    problem: "Students feel overwhelmed and unsure which clubs fit them, and clubs struggle to reach them.",
    objective: "Help students explore, join and engage with clubs, and give clubs tools to grow.",
    contribution: [
      "Personalized dashboard and club directory with reviews and ratings.",
      "AI chatbot for personalized club recommendations.",
      "Gamification: points, badges and mini-games.",
      "Business model: subscriptions, sponsorship, ticketing and advertising."
    ],
    tech: ["Product design", "Chatbot", "Gamification", "Web"],
    images: [
      ["swafy-signup.jpg", "Sign-up flow"],
      ["swafy-dashboard.jpg", "Club dashboard"],
      ["swafy-features.jpg", "Core features"]
    ],
    planets: ["project9"]
  },
  {
    id: "ar", status: "academic", statusLabel: "Finalist · StartupLab",
    title: "Culture AR — Bringing Culture into the Digital World",
    org: "StartupLab", period: "", role: "Developer",
    tagline: "An augmented reality application focused on cultural experiences.",
    problem: "Cultural heritage is hard to make engaging for younger, digital-first audiences.",
    objective: "Use augmented reality to let people experience culture interactively.",
    contribution: ["Built an augmented reality app for cultural experiences, selected as a StartupLab finalist."],
    tech: ["Augmented Reality", "Unity"],
    images: [], icon: "🏛️",
    pending: "Screenshots and demo video coming soon.",
    planets: ["project9", "nebula"]
  },
  {
    id: "stickers", status: "completed", statusLabel: "Web project",
    title: "Space Sticker Shop",
    org: "Personal project", period: "", role: "Developer & designer",
    tagline: "An e-commerce website for custom-designed stickers.",
    problem: "Independent sticker designs need a simple shop to reach buyers.",
    objective: "A space-themed online shop with a product catalog for custom stickers.",
    contribution: ["Built the shop front-end and product catalog for custom sticker sales."],
    tech: ["HTML", "CSS", "JavaScript", "E-commerce"],
    links: [["Visit the shop", "https://lewin007.github.io/space_shop/"], ["Code", "https://github.com/lewin007/space_shop"]],
    images: [], icon: "🪐",
    planets: ["project9"]
  },
  {
    id: "mirrorfit", status: "experiment", statusLabel: "Experiment · Live demo",
    title: "Mirrorfit — Virtual Try-On",
    org: "Personal project", period: "2026", role: "Creator",
    tagline: "A live virtual fitting room in the browser: your webcam, three knits, no app.",
    problem: "Trying clothes online is guesswork — you never see how a piece sits on you.",
    objective: "Dress the person in front of the webcam in real time, entirely on their device.",
    contribution: [
      "Body tracking that places garments on shoulders and hips in real time.",
      "Three fits (slim, regular, oversized) and a hood you pull up by raising a hand above your head.",
      "Works with two people in frame; save a photo of the look.",
      "Runs fully on-device — nothing is uploaded."
    ],
    tech: ["JavaScript", "Pose tracking", "Computer Vision", "Canvas"],
    links: [["Try it live", "https://lewin007.github.io/Mirrorfit/"], ["Code", "https://github.com/lewin007/Mirrorfit"]],
    images: [], icon: "🪞", planets: ["project9", "nebula"]
  },
  {
    id: "stick", status: "experiment", statusLabel: "Game · Live demo",
    title: "Stick Siege — Hand-Tracking Game",
    org: "Personal project", period: "2026", role: "Creator",
    tagline: "A stickman army parachutes in to attack your hand. Fight back with gestures.",
    problem: "Most webcam games use one gesture as a button. I wanted a game where your whole hand is the battlefield.",
    objective: "A fast arcade game controlled only by hand gestures, with a mouse fallback.",
    contribution: [
      "Real-time hand tracking in the browser with one or two hands.",
      "Gesture moves: block, smash, shoot, grab and throw — or make the stickmen dance.",
      "Wave system, score, sound, and 'open palm for two seconds' to restart."
    ],
    tech: ["JavaScript", "MediaPipe hand tracking", "Game development", "Canvas"],
    links: [["Play live", "https://lewin007.github.io/Stick-Siege/"], ["Code", "https://github.com/lewin007/Stick-Siege"]],
    images: [], icon: "🖐️", planets: ["project9", "nebula"]
  },
  {
    id: "airpiano", status: "experiment", statusLabel: "Experiment · Live demo",
    title: "Air Piano & Air DJ",
    org: "Personal project", period: "2026", role: "Creator",
    tagline: "A hand-gesture music instrument — play piano, oud or synth in the air, or DJ with your hands.",
    problem: "Musical instruments are expensive and not always at hand; webcams are everywhere.",
    objective: "Turn a webcam into an expressive instrument with real musical control.",
    contribution: [
      "Dip your fingertips into a virtual keyboard; push faster to play louder, slide sideways to bend.",
      "Piano, plucked oud and synth sounds, plus Arabic maqamat (Hijaz, Rast with quarter tones).",
      "An Air DJ mode with tempo control."
    ],
    tech: ["JavaScript", "MediaPipe hand tracking", "Web Audio", "Music"],
    links: [["Play live", "https://lewin007.github.io/air-piano-dj/"], ["Code", "https://github.com/lewin007/air-piano-dj"]],
    images: [], icon: "🎹", planets: ["project9", "nebula"]
  },
  {
    id: "handpose", status: "experiment", statusLabel: "Experiment · Live demo",
    title: "Hand Pose Characters",
    org: "Personal project", period: "2026", role: "Creator",
    tagline: "Show a hand pose to the camera and its character appears — with both hands.",
    problem: "A playful way to explore hand-pose recognition.",
    objective: "Recognize distinct hand poses in real time and bring a character to life for each one.",
    contribution: ["Hand-pose classification from tracked landmarks, working on both hands.", "A character for each pose, with optional skeleton and camera overlays."],
    tech: ["JavaScript", "MediaPipe hand tracking", "Pose classification"],
    links: [["Try it live", "https://lewin007.github.io/hand-pose-characters/"], ["Code", "https://github.com/lewin007/hand-pose-characters"]],
    images: [], icon: "✌️", planets: ["project9", "nebula"]
  }
];

window.SKILLS = [
  { group: "Languages", items: [["Python", ["chkoun", "aisa", "olive"]], ["C / C++", ["energy", "gas"]], ["JavaScript", ["chkoun", "stick", "airpiano", "mirrorfit", "stickers"]], ["PHP", []]] },
  { group: "Embedded & IoT", items: [["ESP32", ["energy", "home", "olive", "phoenix"]], ["A9G GSM/GPS", ["energy"]], ["Raspberry Pi", ["energy"]], ["PZEM-004T", ["energy"]], ["Arduino", ["gas", "bins"]], ["MQTT", ["energy", "home"]], ["Wi-Fi / GPRS", ["energy"]], ["Sensor integration", ["energy", "gas", "bins", "phoenix"]]] },
  { group: "AI & Machine Learning", items: [["PyTorch", ["aisa"]], ["Tesseract OCR", ["aisa"]], ["Image classification", ["olive", "phoenix"]], ["Document processing", ["aisa"]], ["Card recognition", ["chkoun"]], ["MediaPipe hand tracking", ["stick", "airpiano", "handpose"]], ["Pose tracking", ["mirrorfit"]]] },
  { group: "Data, Cloud & Infra", items: [["Node-RED", ["energy"]], ["SQLite", ["energy"]], ["TLS", ["energy"]], ["AWS (S3, Lambda, SageMaker, SNS, IoT Core)", ["olive", "phoenix"]], ["Adafruit IO / IFTTT", ["home"]]] },
  { group: "Web", items: [["HTML / CSS", ["stickers", "mirrorfit"]], ["Canvas & Web Audio", ["airpiano", "stick"]], ["React", []]] },
  { group: "Mobile & Games", items: [["Flutter", ["olive"]], ["Unity", ["ar"]]] },
  { group: "Creative", items: [["Photoshop", []], ["Illustrator", []], ["Premiere Pro", []]] },
  { group: "Tools", items: [["Git", []], ["Jira", []], ["Tinkercad", ["gas"]]] }
];
window.EXPLORING = ["Three.js", "Blender", "Firebase / Firestore", "n8n automation", "AI APIs", "Interactive 3D"];

window.TIMELINE = [
  ["2021", "Baccalaureate in Mathematics", "Lycée Route de la Plage, Soliman"],
  ["2023 – 2025", "Applied Licence (BSc) in Embedded Systems & IoT — Mention Très Bien", "Université Centrale Privée des Sciences Informatiques et des Télécommunications"],
  ["2023", "Metaverse Hackathon", "AR/VR digital experience development · ISAMM"],
  ["Jul – Aug 2023", "Technical Internship — AI Developer", "AISA · Services Administratifs, Soliman"],
  ["2024", "Swafython 2024", "Student club discovery platform · Team TuniRisers"],
  ["2024", "B2B Hackathon 2024", "Training-center matchmaking platform · AIESEC Bardo"],
  ["Oct 2024", "AI Hackflow 2024", "Phoenix — ML waste-management robot · Club Deepflow"],
  ["Nov 2024", "IAMM 2024", "Olive disease detection work accepted and presented"],
  ["Feb – Jun 2025", "Final-Year Project — Project Lead", "Hybrid IoT Energy Management System · CIPEM, Tunis"]
];

window.LANGUAGES = [
  ["Arabic", "Native"],
  ["English", "C1 (Gymglish) · B2 (Duolingo English Test)"],
  ["French", "B2 (Frantastique)"],
  ["German", "B1 — telc certificate, progressing toward B2/C1"]
];

window.CERTS = [
  ["c00", "AWS Academy Cloud Foundations", "AWS Academy · Nov 2024", "https://www.credly.com/go/rGiAwjTg"],
  ["c02", "Python Essentials 1", "Cisco Networking Academy · Oct 2024"],
  ["c07", "Node-RED Fundamentals", "Node-RED Academy · FlowFuse"],
  ["c03", "Energy Analytics with Power BI and IoT", "Udemy · 2025"],
  ["c04", "Microsoft Azure: From Zero to Hero", "Udemy · 2025"],
  ["c06", "IAMM 2024 — Conference participation", "Olive tree disease detection with IoT & AI"],
  ["c01", "AI Hackflow West World Edition", "Participation · Oct 2024"],
  ["c15", "Big Data & Digital Marketing", "Université Centrale"],
  ["c08", "Graphic Design", "Club MIT · Feb 2023"],
  ["c09", "Blockchain · CATIA · Illustrator · Game Dev", "Club CryptoArt"],
  ["c11", "21st Century Skills Certificate", "Honoris Online Academy · 2024"],
  ["c13", "Sustainability, Work Ethics & Gender Equity", "Honoris Online Academy · 2024"],
  ["c10", "Digital Skills micro-certification", "Honoris · 2023"],
  ["c12", "Personal Skills micro-certification", "Honoris · 2024"],
  ["c14", "Social Skills micro-certification", "Honoris · 2024"],
  ["c16", "English — 18-month programme", "Gymglish · 2022–2024"],
  ["c17", "French — 18-month programme", "Frantastique · 2022–2024"],
  ["c05", "German Exam Preparation — B1", "Udemy · 2025"]
];

window.LEADERSHIP = [
  ["Enactus", "Organized events, helped plan university ceremonies, and worked on social-entrepreneurship projects aligned with the UN SDGs."],
  ["Cultural Club", "Cultural event planning, student engagement and community activities."],
  ["We Are Tunis", "Sponsorship and operations support for cultural initiatives."]
];
window.INTERESTS = ["Travel & cultures", "Community events", "Theatre & storytelling", "Tennis", "Chess", "Game development", "Digital art & design"];

window.VENTURES = [
  { name: "CHUNIJIA", kind: "Tunisian streetwear brand", line: "Born from Tunisia. Not a destination — a mindset.", text: "Black-and-white editorial streetwear with oversized silhouettes and Tunisian cultural references. Brand identity, T-shirt design, production, social media and product photography.", links: [["Website", "https://chunijia.tech"], ["Instagram", "https://www.instagram.com/chu_ni_ji_a/"]], color: "#f5f5f5" },
  { name: "THE MEMORY GAME", kind: "Personalized video-game gift studio", line: "Your memories. Your people. Your game.", text: "Customers share photos, stories and personalities; the studio turns them into a playable, personalized 2D game — birthdays, couples, friendship adventures.", links: [["Website & demo", "https://lewin007.github.io/TheMemoryGame/"], ["Instagram", "https://www.instagram.com/thememorygame/"]], color: "#ffb547" },
  { name: "PLANET STICKERS", kind: "Sticker & illustration series", line: "The Lost Folklore · The Unofficial Reality of Tunisia", text: "Stickers and illustrations exploring Tunisian folklore, proverbs, everyday objects and street culture — أرشيف الحكايات التونسية.", links: [["Instagram", "https://www.instagram.com/planet_stickers_x/"]], color: "#7cf29a" },
  { name: "STORYTIME", kind: "Short-form video", line: "Stories, edited for the feed.", text: "Storytelling videos and social media edits.", links: [["Instagram", "https://www.instagram.com/story_time_man/"]], color: "#22d3ee" },
  { name: "THE LAST LOUAGE OF THE NIGHT", kind: "Mystery storytelling series", line: "Suspense, set in Tunisian streets.", text: "AI-assisted suspense and mystery videos with cliffhangers, local settings and cartoon-inspired visuals.", links: [["Instagram", "https://www.instagram.com/thelastlouageofthenight/"]], color: "#c084fc" },
  { name: "5arja", kind: "Concept", line: "Where are we going tonight?", text: "A Tunisian social discovery concept to find activities and organize outings with friends.", links: [], color: "#ff7a90" },
  { name: "Smart product experiments", kind: "Prototypes & ideas", line: "QR · NFC · E-ink", text: "QR review stands for cafés, NFC smart products, e-ink NFC keychains and digital tools for local businesses.", links: [], color: "#9fb4ff" }
];

/* PLANETS — order = tour order. voice: file in assets/audio (optional). */
window.PLANETS = [
  { id: "technova", n: "01", name: "TECHNOVA", sub: "Skills, Programming & Technologies",
    colors: ["#0b3b5a", "#22d3ee", "#c9fbff"], type: 0, size: 8.5, pos: [-62, 10, -18],
    line: "This is TECHNOVA, my toolbox. Every technology here links back to a real project — no fake skill bars, I promise.", expr: "confident", voice: "planet_technova" },
  { id: "project9", n: "02", name: "PROJECT-9", sub: "Engineering & Software Projects",
    colors: ["#5a1f0b", "#ff8a3d", "#ffd8a8"], type: 1, size: 11, pos: [-26, -8, -4],
    line: "PROJECT-9! Each little moon orbiting here is a project. The big one is my flagship: a hybrid IoT energy management system.", expr: "excited", voice: "planet_project9" },
  { id: "nebula", n: "03", name: "NEBULA", sub: "Artificial Intelligence & Computer Vision",
    colors: ["#2a0b4a", "#b07cff", "#ff9ad5"], type: 2, size: 9, pos: [10, 13, -30],
    line: "NEBULA is where the machines learn to see — OCR, image classification, and plant disease detection. You can even steer this ship with your hand.", expr: "smile", voice: "planet_nebula" },
  { id: "orbital", n: "04", name: "ORBITAL", sub: "IoT, Embedded Systems, Robotics & Energy",
    colors: ["#0b3a2a", "#3ee29a", "#e7ffd0"], type: 3, size: 9.5, pos: [38, -9, -10],
    line: "ORBITAL — real hardware lives here. ESP32s, sensors, MQTT, and the energy grid from my final-year project.", expr: "confident", voice: "planet_orbital" },
  { id: "origin", n: "05", name: "ORIGIN", sub: "Education, Experience & Personal Story",
    colors: ["#c9853f", "#1aa6b7", "#f6e3b4"], type: 4, size: 8, pos: [70, 12, -26],
    line: "ORIGIN. My home world. Where I studied, where I've worked, and a few things about me that aren't on a circuit board.", expr: "smile", voice: "planet_origin" },
  { id: "unknown", n: "06", name: "UNKNOWN", sub: "Entrepreneurship, Experiments & Future Ideas",
    colors: ["#0a0614", "#ff3df2", "#c6ff3d"], type: 5, size: 8, pos: [92, -12, -46],
    line: "Careful, this is UNKNOWN. Brands, games, stories and strange prototypes. Some ideas are still being built — that's the interesting part.", expr: "excited", voice: "planet_unknown" }
];

/* Captain Azi's prewritten lines. id = audio filename (assets/audio/<id>.mp3). */
window.LINES = {
  intro: [
    { id: "intro_01", expr: "excited", text: "Hey! You're finally here." },
    { id: "intro_02", expr: "smile", text: "Welcome aboard. I'm Aziz — but up here, call me Captain Azi." },
    { id: "intro_03", expr: "confident", text: "I build technology that connects worlds. Don't worry, I've got something interesting to show you." },
    { id: "intro_04", expr: "excited", text: "Ready to explore my universe?" }
  ],
  free: { id: "free_01", expr: "smile", text: "Alright, the controls are yours. Click any planet, or use the arrow keys. I'll be right here." },
  tourEnd: { id: "tour_end", expr: "smile", text: "That's the whole universe. Thanks for flying with me! Want to talk? My contact frequencies are in the top bar." },
  back: { id: "back_hub", expr: "neutral", text: "Back at the hub. Where to next?" },
  gestureOn: { id: "gesture_on", expr: "surprised", text: "Whoa, I can see your hand! Point at a planet and hold still to fly there, pinch to click, and make a fist to come back." },
  gestureOff: { id: "gesture_off", expr: "neutral", text: "Camera off. Mouse and keyboard it is." },
  idle: { id: "idle_01", expr: "thinking", text: "Not sure where to go? Try PROJECT-9 — that's where the real engineering is." }
};

window.FAQ = [
  { q: "What's your strongest project?", id: "faq_strongest", expr: "confident", go: "energy",
    a: "My hybrid IoT energy management system. ESP32 and PZEM-004T sensors, Wi-Fi and GPRS, MQTT over TLS, and a Node-RED dashboard on a Raspberry Pi with anomaly detection. It reported plus or minus three percent accuracy and nine point two percent energy savings." },
  { q: "Tell me about your IoT experience", id: "faq_iot", expr: "smile", go: "orbital",
    a: "IoT is my main field — I hold a bachelor's in Embedded Systems and IoT. I've built energy monitoring, smart home automation, gas detection and smart bins, mostly with ESP32, Arduino, Raspberry Pi and MQTT." },
  { q: "What did you build with AI?", id: "faq_ai", expr: "thinking", go: "nebula",
    a: "AISA, an accounting assistant using Tesseract OCR and PyTorch. An olive tree disease detector, accepted at IAMM 2024. And Phoenix, an ML waste-sorting system from Hackflow 2024." },
  { q: "What are you exploring now?", id: "faq_now", expr: "excited", go: "unknown",
    a: "Three.js, gesture control with MediaPipe, automation with n8n, and turning ideas into products — like personalized video games and a Tunisian streetwear brand." },
  { q: "What's Chkoun Rbe7?", id: "faq_chkoun", expr: "excited", go: "chkoun",
    a: "My favourite side project! A computer-vision referee for Chkobba. Put a phone over the café table and it reads every card, counts karta, dinari, 7aya and bermila, spots each chkobba — and roasts the loser in Tounsi." },
  { q: "How can I contact you?", id: "faq_contact", expr: "smile", go: null,
    a: "Easiest is LinkedIn or email — both are in the top bar. My code lives on GitHub under lewin007." }
];
