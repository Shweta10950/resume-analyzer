import React, { useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [jobDesc, setJobDesc] = useState("");

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) {
      alert("Please select a resume first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("jobDescription", jobDesc);

    try {
      setLoading(true);
      const response = await axios.post("http://localhost:5000/upload", formData);
      setResult(response.data);
    } catch (error) {
      console.error("Upload error:", error.response?.data || error.message);
      alert(error.response?.data?.error || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const score = result?.atsScore || 0;
  const scoreOffset = 440 - (440 * score) / 100;

  return (
    <div className="app-shell">
      <div className="orb orb-1"></div>
      <div className="orb orb-2"></div>
      <div className="orb orb-3"></div>

      <div className="dashboard">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-icon">AI</div>
            <div>
              <h2>Resume Analyzer</h2>
              <p>ATS Dashboard</p>
            </div>
          </div>

          <div className="sidebar-card">
            <h3>Upload Resume</h3>
            <label className="input-label">Resume PDF</label>
            <input type="file" accept=".pdf" onChange={handleFileChange} className="file-input" />
            {file && <p className="selected-file">{file.name}</p>}

            <label className="input-label">Job Description</label>
            <textarea
              className="job-textarea"
              placeholder="Paste the job description here..."
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
            />

            <button
              className="analyze-btn"
              onClick={handleUpload}
              disabled={loading}
            >
              {loading ? "Analyzing..." : "Analyze Resume"}
            </button>
          </div>

          <div className="sidebar-card mini-card">
            <h4>Tips</h4>
            <ul>
              <li>Add exact job keywords</li>
              <li>Include project links</li>
              <li>Quantify achievements</li>
              <li>Use clear section headings</li>
            </ul>
          </div>
        </aside>

        <main className="main-content">
          <section className="hero-panel">
            <div>
              <span className="pill">AI-Powered Screening</span>
              <h1>Match your resume to the job faster</h1>
              <p>
                Upload your resume, compare it with a target role, and get
                missing keywords, ATS breakdown, improvement areas, and a quick summary.
              </p>
            </div>
          </section>

          {!result ? (
            <section className="empty-state">
              <div className="empty-card">
                <h2>No analysis yet</h2>
                <p>Upload a resume and job description to see the full ATS dashboard.</p>
              </div>
            </section>
          ) : (
            <>
              <section className="top-grid">
                <div className="panel score-panel">
                  <div className="score-ring-wrap">
                    <svg className="score-ring" width="170" height="170">
                      <circle className="ring-bg" cx="85" cy="85" r="70" />
                      <circle
                        className="ring-progress"
                        cx="85"
                        cy="85"
                        r="70"
                        style={{ strokeDashoffset: scoreOffset }}
                      />
                    </svg>
                    <div className="score-center">
                      <span className="score-number">{score}</span>
                      <span className="score-text">/100</span>
                    </div>
                  </div>
                  <h3>ATS Score</h3>
                  <p className="score-level">{result.atsLevel}</p>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h3>ATS Breakdown</h3>
                  </div>

                  <div className="metric">
                    <span>Contact Info</span>
                    <strong>{result.atsBreakdown?.contactInfo || 0}</strong>
                  </div>
                  <div className="metric-bar"><span style={{ width: `${(result.atsBreakdown?.contactInfo || 0) * 10}%` }}></span></div>

                  <div className="metric">
                    <span>Skills</span>
                    <strong>{result.atsBreakdown?.skills || 0}</strong>
                  </div>
                  <div className="metric-bar"><span style={{ width: `${(result.atsBreakdown?.skills || 0) * 10}%` }}></span></div>

                  <div className="metric">
                    <span>Education</span>
                    <strong>{result.atsBreakdown?.education || 0}</strong>
                  </div>
                  <div className="metric-bar"><span style={{ width: `${(result.atsBreakdown?.education || 0) * 10}%` }}></span></div>

                  <div className="metric">
                    <span>Experience</span>
                    <strong>{result.atsBreakdown?.experience || 0}</strong>
                  </div>
                  <div className="metric-bar"><span style={{ width: `${(result.atsBreakdown?.experience || 0) * 10}%` }}></span></div>

                  <div className="metric">
                    <span>Projects</span>
                    <strong>{result.atsBreakdown?.projects || 0}</strong>
                  </div>
                  <div className="metric-bar"><span style={{ width: `${(result.atsBreakdown?.projects || 0) * 10}%` }}></span></div>

                  <div className="metric">
                    <span>Keyword Match</span>
                    <strong>{result.atsBreakdown?.keywordMatch || 0}</strong>
                  </div>
                  <div className="metric-bar"><span style={{ width: `${Math.min(result.atsBreakdown?.keywordMatch || 0, 40) * 2.5}%` }}></span></div>

                  <div className="metric penalty-row">
                    <span>Penalties</span>
                    <strong>{result.atsBreakdown?.penalties || 0}</strong>
                  </div>
                </div>
              </section>

              <section className="content-grid">
                <div className="panel">
                  <h3>Matched Skills</h3>
                  <div className="tags">
                    {(result.matchedKeywords || []).length > 0 ? (
                      result.matchedKeywords.map((item, i) => (
                        <span className="tag success" key={i}>{item}</span>
                      ))
                    ) : (
                      <p className="muted">No matched keywords found.</p>
                    )}
                  </div>
                </div>

                <div className="panel">
                  <h3>Missing Skills</h3>
                  <div className="tags">
                    {(result.missingKeywords || []).length > 0 ? (
                      result.missingKeywords.map((item, i) => (
                        <span className="tag danger" key={i}>{item}</span>
                      ))
                    ) : (
                      <p className="muted">No missing keywords found.</p>
                    )}
                  </div>
                </div>

                <div className="panel">
                  <h3>Missing Sections</h3>
                  {(result.missingSections || []).length > 0 ? (
                    <ul className="list">
                      {result.missingSections.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No missing sections found.</p>
                  )}
                </div>

                <div className="panel">
                  <h3>Skills</h3>
                  <div className="tags">
                    {(result.skills || []).length > 0 ? (
                      result.skills.map((item, i) => (
                        <span className="tag neutral" key={i}>{item}</span>
                      ))
                    ) : (
                      <p className="muted">No skills extracted.</p>
                    )}
                  </div>
                </div>

                <div className="panel">
                  <h3>Education</h3>
                  {(result.education || []).length > 0 ? (
                    <ul className="list">
                      {result.education.map((edu, i) => (
                        <li key={i}>{typeof edu === "object" ? JSON.stringify(edu) : edu}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No education found.</p>
                  )}
                </div>

                <div className="panel">
                  <h3>Experience</h3>
                  {(result.experience || []).length > 0 ? (
                    <ul className="list">
                      {result.experience.map((exp, i) => (
                        <li key={i}>{typeof exp === "object" ? JSON.stringify(exp) : exp}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No experience found.</p>
                  )}
                </div>

                <div className="panel">
                  <h3>Projects</h3>
                  {(result.projects || []).length > 0 ? (
                    <ul className="list">
                      {result.projects.map((project, i) => (
                        <li key={i}>{typeof project === "object" ? JSON.stringify(project) : project}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No projects found.</p>
                  )}
                </div>

                <div className="panel full-width">
                  <h3>Summary</h3>
                  <p>{result.summary || "No summary available."}</p>
                </div>

                <div className="panel full-width">
                  <h3>Suggestions</h3>
                  {(result.suggestions || []).length > 0 ? (
                    <ul className="list">
                      {result.suggestions.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No suggestions available.</p>
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;