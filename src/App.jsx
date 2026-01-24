import React from 'react';
import './App.css';

function App() {
  return (
    <div className="portfolio-container">
      {/* Header Section */}
      <header className="header">
        <h1>Aman Kumar</h1>
        <p className="subtitle">Computer Science Undergraduate | React Developer</p>
        <div className="contact-links">
          <a href="https://github.com/amankr45" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://linkedin.com/in/aman-kumar-nistcse" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="mailto:amankrpes@gmail.com">Email Me</a>
        </div>
      </header>

      {/* Summary Section */}
      <section className="section">
        <h2>Professional Summary</h2>
        <p>
          Computer Science undergraduate (Class of 2027) with a strong foundation in Full Stack Web Development. 
          Proficient in building interactive user interfaces using React.js and developing robust backend logic with Java and Python.
        </p>
      </section>

      {/* Projects Section - Matches Resume */}
      <section className="section">
        <h2>Projects</h2>
        <div className="projects-grid">
          
          {/* Project 1 */}
          <div className="project-card">
            <h3>Personal Portfolio Website</h3>
            <p><strong>Tech Stack:</strong> React.js, CSS3, Vite</p>
            <ul>
              <li>Developed a responsive personal portfolio to showcase technical skills.</li>
              <li>Implemented modern UI/UX principles with CSS3 and Flexbox.</li>
              <li>Deployed via Vercel for continuous integration.</li>
            </ul>
          </div>

          {/* Project 2 */}
          <div className="project-card">
            <h3>Algorithmic Problem Solving</h3>
            <p><strong>Tech Stack:</strong> Java, Python</p>
            <ul>
              <li>Solved 100+ data structures and algorithms problems on LeetCode.</li>
              <li>Implemented core algorithms including Sorting and Graph traversals.</li>
              <li>Optimized code for time and space complexity.</li>
            </ul>
          </div>

        </div>
      </section>

      {/* Skills Section */}
      <section className="section">
        <h2>Technical Skills</h2>
        <div className="skills-container">
          <span className="skill">Java</span>
          <span className="skill">Python</span>
          <span className="skill">React.js</span>
          <span className="skill">SQL</span>
          <span className="skill">Git/GitHub</span>
          <span className="skill">Data Structures</span>
        </div>
      </section>
      
      <footer>
        <p>© 2026 Aman Kumar. Built with React & Vite.</p>
      </footer>
    </div>
  );
}

export default App;