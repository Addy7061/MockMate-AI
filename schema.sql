-- ==========================================
-- MockMate Database Schema
-- Production-Ready Relational Structure (PostgreSQL/MySQL Compliant)
-- Designed for Parul University CSE Flagship Project
-- ==========================================

-- 1. Users Table (Core authentication and account metadata)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    age INT,
    gender VARCHAR(10),
    status VARCHAR(20) DEFAULT 'Student', -- Student, Employed, Job Seeker
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);

-- 2. Resumes Table (Stores uploaded resumes and extracted text)
CREATE TABLE resumes (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    resume_url TEXT, -- Path/S3 URL to resume PDF
    extracted_text TEXT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_resumes_user ON resumes(user_id);

-- 3. Candidate Profile Table (Parsed profile information from resume)
CREATE TABLE candidate_profiles (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    education VARCHAR(200),
    specialization VARCHAR(200),
    grad_year INT,
    college VARCHAR(250),
    experience_years INT DEFAULT 0,
    github_link TEXT,
    linkedin_link TEXT,
    active_plan VARCHAR(20) DEFAULT 'Free', -- Free, Pro, College, Recruiter
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_profiles_user ON candidate_profiles(user_id);

-- 4. Skills Table (Standardized master list of technologies/concepts)
CREATE TABLE skills (
    id SERIAL PRIMARY KEY,
    skill_name VARCHAR(100) UNIQUE NOT NULL
);

-- 5. User Skills Table (Mapping users to their verified/resume skills)
CREATE TABLE user_skills (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    skill_id INT REFERENCES skills(id) ON DELETE CASCADE,
    UNIQUE(user_id, skill_id)
);

-- 6. Projects Table (Extracted projects from resume or manual entries)
CREATE TABLE projects (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    project_name VARCHAR(200) NOT NULL,
    description TEXT,
    tech_stack TEXT -- Comma-separated or JSON list
);
CREATE INDEX idx_projects_user ON projects(user_id);

-- 7. Courses Table (Master table of academic degree categories)
CREATE TABLE courses (
    id SERIAL PRIMARY KEY,
    course_name VARCHAR(200) UNIQUE NOT NULL
);

-- 8. Subjects Table (Subjects/Streams associated with specific courses)
CREATE TABLE subjects (
    id SERIAL PRIMARY KEY,
    course_id INT REFERENCES courses(id) ON DELETE CASCADE,
    subject_name VARCHAR(200) NOT NULL,
    UNIQUE(course_id, subject_name)
);
CREATE INDEX idx_subjects_course ON subjects(course_id);

-- 9. Question Bank Table (Master database of technical and HR questions)
CREATE TABLE question_bank (
    id SERIAL PRIMARY KEY,
    course_id INT REFERENCES courses(id) ON DELETE SET NULL,
    subject_id INT REFERENCES subjects(id) ON DELETE SET NULL,
    skill_name VARCHAR(100), -- Associated skill if specific
    difficulty VARCHAR(20) DEFAULT 'Medium', -- Easy, Medium, Hard
    question_type VARCHAR(50) DEFAULT 'Technical', -- Technical, HR, Behavioral, Coding, Project
    question_text TEXT NOT NULL,
    expected_answer TEXT,
    tags TEXT, -- Comma-separated tags
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_qbank_course_subject ON question_bank(course_id, subject_id);
CREATE INDEX idx_qbank_difficulty ON question_bank(difficulty);

-- 10. Interview Sessions Table (Tracks sessions launched by candidates)
CREATE TABLE interview_sessions (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    interview_mode VARCHAR(100) DEFAULT 'Generic', -- Generic, Google, Amazon, TCS, etc.
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP,
    overall_score FLOAT DEFAULT 0.0,
    is_cheated BOOLEAN DEFAULT FALSE
);
CREATE INDEX idx_sessions_user ON interview_sessions(user_id);

-- 11. Asked Questions Table (Maintains history to prevent repetition)
CREATE TABLE asked_questions (
    id SERIAL PRIMARY KEY,
    session_id INT REFERENCES interview_sessions(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    question_id INT REFERENCES question_bank(id) ON DELETE CASCADE,
    asked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_asked_questions_user ON asked_questions(user_id);
CREATE INDEX idx_asked_questions_session ON asked_questions(session_id);

-- 12. Candidate Answers Table (Evaluations of candidate responses)
CREATE TABLE answers (
    id SERIAL PRIMARY KEY,
    session_id INT REFERENCES interview_sessions(id) ON DELETE CASCADE,
    question_id INT REFERENCES question_bank(id) ON DELETE CASCADE,
    answer_text TEXT NOT NULL,
    score FLOAT DEFAULT 0.0, -- Score out of 10
    feedback TEXT,
    sentiment VARCHAR(20) DEFAULT 'neutral' -- confident, nervous, hesitant
);
CREATE INDEX idx_answers_session ON answers(session_id);

-- 13. Weak Topics Table (Tracks candidate weaknesses for learning loops)
CREATE TABLE weak_topics (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    subject_name VARCHAR(100) NOT NULL,
    weakness_score FLOAT DEFAULT 0.0, -- Percentage score of incorrectness
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_weakness_user ON weak_topics(user_id);

-- 14. Company Interview Patterns Table (Master company profile registry)
CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    company_name VARCHAR(100) UNIQUE NOT NULL
);

-- 15. Company Question Mapping Table (Pre-maps questions to company hiring history)
CREATE TABLE company_questions (
    id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(id) ON DELETE CASCADE,
    question_id INT REFERENCES question_bank(id) ON DELETE CASCADE,
    UNIQUE(company_id, question_id)
);

-- 16. Resume ATS Reports Table (Stores ATS scanner critique reports)
CREATE TABLE ats_reports (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    ats_score FLOAT NOT NULL,
    missing_keywords TEXT, -- JSON array string
    suggestions TEXT, -- JSON array string
    github_suggestions TEXT, -- JSON array string
    linkedin_suggestions TEXT, -- JSON array string
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_ats_user ON ats_reports(user_id);

-- 17. AI Generated Questions Table (Tracks dynamically compiled questions)
CREATE TABLE generated_questions (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    session_id INT REFERENCES interview_sessions(id) ON DELETE CASCADE,
    generated_question TEXT NOT NULL,
    embedding_vector TEXT, -- Vector representation for similarity calculations
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_generated_q_session ON generated_questions(session_id);


-- ==========================================
-- SEED DATA & MOCK RECORDS SET
-- ==========================================

-- Populate Master Companies
INSERT INTO companies (company_name) VALUES 
('Google'), ('Amazon'), ('TCS'), ('Infosys'), ('Wipro'), ('Accenture'), ('Generic');

-- Populate Master Courses
INSERT INTO courses (course_name) VALUES 
('B.Tech CSE'), ('B.Tech AI & Data Science'), ('B.Tech IT'), ('B.Tech Cyber Security'),
('BCA'), ('MCA'), ('MBA'), ('BBA'), ('B.Com'), ('MBBS'), ('Nursing'), ('B.Pharm'), ('LLB'), ('UX/UI Design'), ('BA');

-- Populate Subjects under B.Tech CSE (Course ID = 1)
INSERT INTO subjects (course_id, subject_name) VALUES 
(1, 'DSA'), (1, 'DBMS'), (1, 'OS'), (1, 'CN'), (1, 'OOP');

-- Populate Subjects under BCA (Course ID = 5)
INSERT INTO subjects (course_id, subject_name) VALUES 
(5, 'Programming'), (5, 'SQL'), (5, 'Web Development');

-- Populate Subjects under MBA (Course ID = 7)
INSERT INTO subjects (course_id, subject_name) VALUES 
(7, 'Marketing'), (7, 'HR'), (7, 'Finance');

-- Populate Subjects under Pharmacy (Course ID = 12)
INSERT INTO subjects (course_id, subject_name) VALUES 
(12, 'Pharmacology'), (12, 'Medicinal Chemistry');

-- Populate Subjects under Law (Course ID = 13)
INSERT INTO subjects (course_id, subject_name) VALUES 
(13, 'Constitutional Law'), (13, 'Corporate Law');

-- Populate Standard Master Skills
INSERT INTO skills (skill_name) VALUES 
('Python'), ('Java'), ('React'), ('Node.js'), ('DBMS'), ('OS'), ('SQL'), ('DSA'), ('Networking'), ('Machine Learning');

-- Seed Sample Questions in Question Bank (B.Tech CSE Course = 1)
INSERT INTO question_bank (course_id, subject_id, skill_name, difficulty, question_type, question_text, expected_answer, tags) VALUES 
(1, 1, 'DSA', 'Medium', 'Technical', 'Explain time complexity and space complexity of Quicksort. What is the worst-case scenario?', 'Worst case is O(N^2) when elements are already sorted or reverse sorted and pivot selection is poor. Average case is O(N log N).', 'sorting,algorithms,complexity'),
(1, 2, 'DBMS', 'Medium', 'Technical', 'What is database normalization? Explain 1NF, 2NF, and 3NF with examples.', 'Normalization splits tables to remove redundancy. 1NF removes duplicate columns, 2NF removes partial dependency, 3NF removes transitive dependency.', 'database,normalization,sql'),
(1, 3, 'OS', 'Easy', 'Technical', 'Explain the differences between process and thread in operating systems.', 'A process is an executing program instance with isolated memory space. A thread is the smallest execution unit sharing resources within the parent process.', 'os,threads,memory');

-- Seed Sample Questions in Question Bank (Law Course = 13)
INSERT INTO question_bank (course_id, subject_id, skill_name, difficulty, question_type, question_text, expected_answer, tags) VALUES 
(13, 8, NULL, 'Hard', 'Technical', 'What constitute the essential elements of a valid contract? Explain the doctrine of promissory estoppel.', 'Valid contract needs offer, acceptance, consideration, capacity, and free consent. Promissory estoppel stops a party from backing out of a promise.', 'contracts,estoppel,civil');
