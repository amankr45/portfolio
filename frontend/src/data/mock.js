// Portfolio Mock Data - Will be replaced by backend API calls

export const personalInfo = {
  name: "Aman Kumar",
  tagline: "CS Undergrad & Full-Stack Developer",
  heroTitle: ["Crafting", "Efficient", "Code"],
  heroDescription:
    "Computer Science undergraduate with a passion for building high-performance web applications and solving complex algorithmic challenges. Transforming logic into elegant, scalable solutions.",
  email: "amankrpes@gmail.com",
  github: "https://github.com/amankr45",
  linkedin: "https://linkedin.com/in/aman-kumar-nistcse",
  location: "India",
  resumeUrl: "https://github.com/amankr45",
  status: "OPEN_TO_WORK",
};

export const metrics = [
  { label: "PROBLEMS_SOLVED", value: "100+" },
  { label: "PROJECTS_BUILT", value: "5+" },
  { label: "STACK", value: "FULL_STACK" },
];

export const navLinks = [
  { label: "HOME", href: "#home" },
  { label: "CAREER", href: "#career" },
  { label: "PROJECTS", href: "#projects" },
  { label: "SKILLS", href: "#skills" },
  { label: "ACHIEVEMENTS", href: "#achievements" },
  { label: "CONTACT", href: "#contact" },
];

export const aboutData = {
  title: "ABOUT_ME",
  description:
    "I'm a Computer Science undergraduate (Class of 2027) with a strong foundation in Full Stack Web Development. I build interactive user interfaces with React.js and develop robust backend systems with Java and Python. My approach combines clean code architecture with algorithmic precision to deliver solutions that perform.",
  highlights: [
    { label: "FOCUS", value: "Full-Stack Development" },
    { label: "APPROACH", value: "Algorithm-First Design" },
    { label: "EDUCATION", value: "B.Tech CSE (2027)" },
    { label: "STATUS", value: "Actively Learning" },
  ],
};

export const experiencesData = [
  {
    id: 1,
    companyName: "Open Source",
    position: "Backend Developer",
    employmentType: "Self Learning",
    location: "Remote",
    startDate: "2025-01-01",
    endDate: null,
    currentlyWorking: true,
    description:
      "Building production-ready backend applications using FastAPI, SQLAlchemy, PostgreSQL, Docker, and Clean Architecture.",
    companyLogo: null,
    displayOrder: 1,
  },
];

export const educationsData = [
  {
    id: 1,
    institutionName: "XYZ Institute of Technology",
    degree: "Bachelor of Technology",
    fieldOfStudy: "Computer Science and Engineering",
    location: "India",
    startDate: "2022-08-01",
    endDate: null,
    currentlyStudying: true,
    grade: null,
    description:
      "Focused on Data Structures & Algorithms, Java, Spring Boot, FastAPI, SQL, Operating Systems, Computer Networks and System Design.",
    institutionLogo: null,
    displayOrder: 1,
  },
];

export const certificatesData = [
  {
    id: 1,
    title: "Java Programming",
    issuer: "Udemy",
    issueDate: "2024-12-01",
    expiryDate: null,
    credentialId: null,
    credentialUrl: null,
    imageUrl: null,
    featured: true,
    displayOrder: 1,
  },
  {
    id: 2,
    title: "Python Programming",
    issuer: "Udemy",
    issueDate: "2025-01-01",
    expiryDate: null,
    credentialId: null,
    credentialUrl: null,
    imageUrl: null,
    featured: true,
    displayOrder: 2,
  },
];

export const socialLinksData = [
  {
    id: 1,
    platform: "GitHub",
    url: "https://github.com/amankr45",
    icon: "github",
    username: "amankr45",
    featured: true,
    displayOrder: 1,
  },
  {
    id: 2,
    platform: "LinkedIn",
    url: "https://linkedin.com/in/aman-kumar-nistcse",
    icon: "linkedin",
    username: "aman-kumar-nistcse",
    featured: true,
    displayOrder: 2,
  },
  {
    id: 3,
    platform: "LeetCode",
    url: "https://leetcode.com/u/amankr45/",
    icon: "code",
    username: "amankr45",
    featured: true,
    displayOrder: 3,
  },
  {
    id: 4,
    platform: "Email",
    url: "mailto:amankrpes@gmail.com",
    icon: "mail",
    username: "amankrpes@gmail.com",
    featured: true,
    displayOrder: 4,
  },
];

export const projectsData = [
  {
    id: 1,
    title: "Personal Portfolio Website",
    codeName: "PROJECT_FOLIO",
    description:
      "Developed a responsive personal portfolio showcasing technical skills with modern UI/UX principles. Features smooth animations, dark theme, and optimized performance.",
    techStack: ["React.js", "CSS3", "Vite"],
    highlights: [
      "Responsive design with Flexbox & Grid",
      "Modern UI/UX with micro-animations",
      "Deployed via Vercel with CI/CD",
    ],
    github: "https://github.com/amankr45",
    live: null,
    image: null,
    status: "DEPLOYED",
    featured: true,
  },
  {
    id: 2,
    title: "Student Management System",
    codeName: "PROJECT_SMS",
    description:
      "A console-based management application built using Java, Spring Framework, JDBC, and PostgreSQL following a clean layered architecture.",
    techStack: ["Java", "Spring", "PostgreSQL"],
    highlights: [
      "Layered service and repository architecture",
      "JDBC persistence with PostgreSQL",
      "Modular CRUD operations and validation",
    ],
    github: "https://github.com/amankr45/student-management-system-java",
    live: null,
    image: null,
    status: "ACTIVE",
    featured: true,
  },
  {
    id: 3,
    title: "Task Management System",
    codeName: "PROJECT_TASK",
    description:
      "Full-stack task management application with user authentication, CRUD operations, and real-time updates. Built with modern web technologies.",
    techStack: ["React.js", "Node.js", "MongoDB"],
    highlights: [
      "User authentication & authorization",
      "RESTful API architecture",
      "Real-time task updates",
    ],
    github: null,
    live: null,
    image: null,
    status: "IN_DEV",
    featured: false,
  },
];

export const skillsData = {
  categories: [
    {
      name: "LANGUAGES",
      skills: [
        { name: "Java", level: 85 },
        { name: "Python", level: 80 },
        { name: "JavaScript", level: 82 },
        { name: "SQL", level: 75 },
        { name: "HTML/CSS", level: 90 },
      ],
    },
    {
      name: "FRAMEWORKS",
      skills: [
        { name: "React.js", level: 85 },
        { name: "Node.js", level: 70 },
        { name: "Express.js", level: 68 },
        { name: "Tailwind CSS", level: 80 },
      ],
    },
    {
      name: "TOOLS",
      skills: [
        { name: "Git/GitHub", level: 88 },
        { name: "VS Code", level: 90 },
        { name: "MongoDB", level: 72 },
        { name: "Vercel", level: 75 },
        { name: "Linux", level: 65 },
      ],
    },
  ],
};

export const achievementsData = [
  {
    id: 1,
    title: "100+ LeetCode Problems",
    description: "Solved 100+ data structures and algorithms problems covering arrays, trees, graphs, and dynamic programming.",
    icon: "code",
    metric: "100+",
    metricLabel: "PROBLEMS",
  },
  {
    id: 2,
    title: "Full-Stack Projects",
    description: "Built and deployed multiple full-stack web applications using modern frameworks and best practices.",
    icon: "layers",
    metric: "5+",
    metricLabel: "PROJECTS",
  },
  {
    id: 3,
    title: "B.Tech Computer Science",
    description: "Pursuing Bachelor of Technology in Computer Science & Engineering with focus on software development.",
    icon: "graduation",
    metric: "2027",
    metricLabel: "CLASS_OF",
  },
  {
    id: 4,
    title: "Open Source Contributor",
    description: "Active contributor to open source projects on GitHub, collaborating with developers worldwide.",
    icon: "git",
    metric: "10+",
    metricLabel: "REPOS",
  },
];

export const experiencesData = [
  {
    id: 1,
    companyName: "Open Source",
    position: "Backend Developer",
    employmentType: "Self Learning",
    location: "Remote",
    startDate: "2025-01-01",
    endDate: null,
    currentlyWorking: true,
    dateRange: "Jan 2025 - Present",
    description:
      "Building production-ready backend applications using FastAPI, SQLAlchemy, PostgreSQL, Docker, and Clean Architecture.",
    companyLogo: null,
    displayOrder: 1,
  },
];

export const educationsData = [
  {
    id: 1,
    institutionName: "XYZ Institute of Technology",
    degree: "Bachelor of Technology",
    fieldOfStudy: "Computer Science and Engineering",
    location: "India",
    startDate: "2022-08-01",
    endDate: null,
    currentlyStudying: true,
    dateRange: "Aug 2022 - Present",
    grade: null,
    description:
      "Focused on Data Structures & Algorithms, Java, Spring Boot, FastAPI, SQL, Operating Systems, Computer Networks and System Design.",
    institutionLogo: null,
    displayOrder: 1,
  },
];

export const certificatesData = [
  {
    id: 1,
    title: "Java Programming",
    issuer: "Udemy",
    issueDate: "2024-12-01",
    expiryDate: null,
    dateRange: "Dec 2024",
    credentialId: null,
    credentialUrl: null,
    imageUrl: null,
    featured: true,
    displayOrder: 1,
  },
  {
    id: 2,
    title: "Python Programming",
    issuer: "Udemy",
    issueDate: "2025-01-01",
    expiryDate: null,
    dateRange: "Jan 2025",
    credentialId: null,
    credentialUrl: null,
    imageUrl: null,
    featured: true,
    displayOrder: 2,
  },
];

export const contactData = {
  title: "INITIATE_CONTACT",
  description: "Have a project in mind or want to collaborate? Send me a message and I'll get back to you within 24 hours.",
  formFields: [
    { name: "name", label: "YOUR_NAME", type: "text", placeholder: "Enter your name..." },
    { name: "email", label: "YOUR_EMAIL", type: "email", placeholder: "Enter your email..." },
    { name: "subject", label: "SUBJECT", type: "text", placeholder: "What's this about?" },
    { name: "message", label: "MESSAGE", type: "textarea", placeholder: "Tell me about your project..." },
  ],
};


