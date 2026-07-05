import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ResumeData {
  skills: string[];
  projects: string[];
  experience: string[];
  education: string[];
  detectedCourse?: string;
}

export interface InterviewMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: Date;
  score?: number;
  feedback?: string;
  code?: string;
}

export interface EvaluationResult {
  score: number; // 1-10
  feedback: string;
  correctAnswer: string;
  sentiment?: 'nervous' | 'confident' | 'hesitant' | 'neutral';
}

export interface FinalReport {
  overallScore: number;
  technicalScore: number;
  communicationScore: number;
  confidenceScore: number;
  grammarScore: number;
  strengths: string[];
  weakTopics: string[];
  roadmap: { topic: string; action: string; duration: string }[];
}

export interface ATSResult {
  score: number;
  missingKeywords: string[];
  rewriteSuggestions: string[];
  githubSuggestions?: string[];
  linkedinSuggestions?: string[];
}

// ----------------------------------------------------
// Mock Data for Demo Mode (if API key is not provided)
// ----------------------------------------------------
const MOCK_QUESTIONS: Record<string, string[]> = {
  frontend: [
    'What is the difference between Virtual DOM and Real DOM in React, and how does reconciliation work?',
    'Explain the box-sizing property in CSS. What is the difference between content-box and border-box?',
    'How do you manage state globally in React, and what are the trade-offs of Redux vs Context API?',
    'What is the difference between server-side rendering (SSR) and static site generation (SSG) in Next.js?',
    'Explain Event Loop in JavaScript. How do microtasks (Promises) and macrotasks (setTimeout) execute?',
    'What is the difference between absolute, relative, fixed, and sticky positioning in CSS?',
    'Explain React hooks rules. Why can they only be called at the top level of your functional component?',
    'What is the purpose of React.memo, useMemo, and useCallback? Explain the trade-offs of premature optimization.',
    'Explain CORS (Cross-Origin Resource Sharing). How do preflight options requests work under the hood?',
    'What is Webpack, and how does code splitting or bundle optimization work for production assets?',
    'How does Javascript handle closures? Provide a real-world debugging scenario where a closure could cause memory leaks.',
    'What is the difference between client-side state and server-state? How does React Query or SWR handle caching?',
    'How does semantic HTML improve SEO and accessibility (a11y) performance for screen readers?',
    'Explain the differences between LocalStorage, SessionStorage, and HTTP cookies. When is each appropriate?',
    'How do Promise.all, Promise.race, Promise.allSettled, and Promise.any differ in their execution flows?'
  ],
  backend: [
    'How does database indexing work under the hood, and what are the trade-offs of using B-Trees?',
    'Explain the difference between SQL and NoSQL. In what scenarios would you choose MongoDB over PostgreSQL?',
    'What are the key differences between monolithic and microservices architectures? How do they handle authentication?',
    'Explain how connection pooling works in a database. Why is it important for Node/FastAPI backends?',
    'What is the REST architectural style? How does it compare to gRPC and GraphQL?',
    'How do you prevent SQL injection, cross-site scripting (XSS), and CSRF in a production API server?',
    'Explain the CAP theorem. How do relational databases differ from NoSQL databases in consistency vs availability?',
    'How does Redis caching work? Explain cache eviction strategies like LRU and LFU.',
    'What is database replication, and what is the difference between master-slave replication and sharding?',
    'What are message queues (e.g. RabbitMQ, Kafka) and why are they used to decouple API services?',
    'Explain JWT (JSON Web Tokens) authentication flow. How do access tokens, refresh tokens, and signature verification work?',
    'Explain horizontal scaling vs vertical scaling. What are the key bottlenecks of scaling a web server stateless structure?',
    'How do database transactions maintain ACID properties? Detail how Write-Ahead Logging (WAL) works.',
    'What are websockets, and how do they differ from long-polling or Server-Sent Events (SSE) for real-time channels?',
    'Explain Docker containerization. How do container layers, image builds, and volumes work under the hood?'
  ],
  general: [
    'Tell me about a challenging technical project you worked on. What was the architecture and what obstacles did you face?',
    'How do you approach debugging a high-CPU or high-memory issue in a production environment?',
    'What is your understanding of CI/CD pipelines, and what tools have you used to automate deployments?',
    'How do you ensure security in web applications? Explain SQL injection, XSS, and how to prevent them.',
    'Describe a scenario where you had a disagreement with a team member on a technical decision. How did you resolve it?',
    'What is Git merge vs Git rebase? Under what circumstances should you avoid rebasing branch histories?',
    'Explain the Single Responsibility Principle and Open-Closed Principle in SOLID design pattern models.',
    'How do you handle error boundaries and logging strategy in a distributed cloud environment (e.g., CloudWatch, ELK)?',
    'What is the difference between unit testing, integration testing, and end-to-end testing? What is testing coverage target?',
    'How would you design a URL shortener service like Bitly? Explain the data store, hashing, and redirect flow.',
    'What is your approach to system refactoring when dealing with legacy spaghetti code with zero unit tests?',
    'How do you balance product delivery deadlines against technical debt accumulation in an agile sprint?',
    'Explain load balancing. How do round-robin, least connections, and IP hash routing algorithms work?',
    'What are the main performance trade-offs of utilizing a third-party managed database vs self-hosting on AWS EC2?',
    'How do you handle API versioning (URI versioning vs Header versioning)? What are the advantages of each?'
  ]
};

const MOCK_QUESTIONS_BY_COURSE: Record<string, string[]> = {
  engineering: [
    'Explain the differences between process and thread in operating systems. How do they share resources?',
    'What is database normalization? Explain 1NF, 2NF, and 3NF with examples.',
    'Explain time complexity and space complexity of Quicksort. What is the worst-case scenario?',
    'How do you handle routing and load balancing in a scalable microservices structure?',
    'What are SOLID design principles? Provide an explanation of the Open-Closed principle.'
  ],
  management: [
    'How do you conduct market research before launching a new product? Detail your methodology.',
    'Explain the SWOT analysis framework. How did you apply it in a project or business scenario?',
    'How do you manage team conflicts and ensure alignment during high-priority sprints?',
    'What is Customer Acquisition Cost (CAC) and Lifetime Value (LTV)? How do you optimize their ratio?',
    'Describe your leadership style when managing cross-functional product development pipelines.'
  ],
  medical: [
    'What are the key clinical indicators of diabetic ketoacidosis (DKA) and its management protocol?',
    'Explain the physiology of the cardiac conduction system. How does an ECG map this electrical activity?',
    'Describe the mechanism of action of beta-blockers. In what clinical cases are they contraindicated?',
    'How do you approach differential diagnosis for an acute abdomen presentation in a patient?',
    'What are the patient communication guidelines when delivering sensitive diagnosis reports?'
  ],
  pharmacy: [
    'What is the difference between pharmacokinetics and pharmacodynamics? Explain absorption, distribution, metabolism, excretion.',
    'Describe drug-drug interactions between warfarin and NSAIDs. What is the pharmacological mechanism?',
    'Explain the process of drug development and clinical trial phases required for FDA approvals.',
    'How do you handle narcotic storage and dispensing protocols according to pharmacy law standards?',
    'What is bioavailability? How does route of administration affect a drug\'s bioavailable concentration?'
  ],
  law: [
    'Explain the difference between cognizable and non-cognizable offenses under Criminal Procedure Code.',
    'What constitute the essential elements of a valid contract? Explain the doctrine of promissory estoppel.',
    'Describe judicial review. How does the Supreme Court enforce constitutional checks and balances?',
    'How do you handle intellectual property copyright disputes regarding digital codebase modifications?',
    'Describe corporate merger clearance guidelines under competition law and antitrust rules.'
  ],
  design: [
    'What is the difference between UI design and UX design? How do you conduct user research testing?',
    'Explain the color theory principles. How do you select a coherent palette for a premium dark mode brand?',
    'What is typography hierarchy? How does typeface selection impact interface usability and read timelines?',
    'Describe your prototyping workflow. How do you translate wireframes to high-fidelity interactions?',
    'How do you design for accessibility (a11y) to accommodate users with visual or motor impairments?'
  ],
  science: [
    'Explain the central dogma of molecular biology. How does transcription differ from translation?',
    'What are PCR (Polymerase Chain Reaction) steps? How do you design specific primers for gene amplification?',
    'Describe chromatography techniques. How do you separate and analyze chemical mixtures in a lab?',
    'Explain the difference between classical statistics and Bayesian probability models.',
    'How do you structure a research methodology to test a null hypothesis in clinical studies?'
  ],
  aviation: [
    'Describe airport terminal operations management and peak-hour passenger flow optimizations.',
    'What are the key safety standards under aviation regulatory bodies (e.g. DGCA, FAA)?',
    'How do you handle customer complaints and crisis management in the hospitality and hotel sector?',
    'Explain food safety control standards (HACCP) in catering technology operations.',
    'What is yield management in aviation ticket sales and pricing allocation models?'
  ],
  arts: [
    'What is media ethics? Explain the guidelines for responsible journalism and investigative reporting.',
    'Describe the impact of mass communication campaigns on public policy developments.',
    'How do you structure a compelling feature story for digital media channels?',
    'Explain social theories analyzing cultural shifts in the modern internet era.',
    'Describe the theatrical staging principles for physical performance expressions.'
  ]
};


const MOCK_TEMPLATES = [
  "Explain the internal mechanics of {skill} and how you implement it in production environments.",
  "What are the common performance bottlenecks when scaling applications utilizing {skill}?",
  "Compare {skill} with its direct alternatives. In what scenario would you avoid {skill}?",
  "How does your project '{project}' handle data flow, database operations, or client state?",
  "If you were tasked to refactor your project '{project}' to handle 50x active traffic, what modifications would you make?",
  "Explain the security considerations and mitigation strategies when working with {skill} or API endpoints.",
  "Describe the architectural layout of '{project}'. What specific choices did you make regarding {skill}?",
  "How do you test and verify components or API logic built using {skill}?"
];

const MOCK_FEEDBACKS = [
  {
    score: 8,
    feedback: "Excellent answer. You clearly understand the core concepts. You explained the internal working correctly and gave a good real-world example.",
    correctAnswer: "Virtual DOM is a lightweight copy of the real DOM. Reconciliation is React's algorithm to diff the virtual DOM trees and update only the changed nodes in the real DOM for optimal performance."
  },
  {
    score: 5,
    feedback: "Decent understanding but your explanation was a bit brief. Try to cover the inner details and mention time/space complexities or real-life trade-offs next time.",
    correctAnswer: "For a complete answer, make sure to detail how state updates trigger diffing, and how React uses key props to map and reuse DOM elements efficiently."
  },
  {
    score: 3,
    feedback: "The answer was weak or incomplete. You missed the core definition and got some of the concepts mixed up. Focus on the foundational basics.",
    correctAnswer: "A complete response should clearly state that virtual DOM allows batching updates, avoiding direct, expensive DOM manipulations."
  }
];

export class GeminiService {
  private static getClient(apiKey: string): GoogleGenerativeAI | null {
    if (!apiKey || apiKey.trim() === '') return null;
    try {
      return new GoogleGenerativeAI(apiKey);
    } catch (e) {
      console.error('Failed to initialize GoogleGenerativeAI client', e);
      return null;
    }
  }

  // Parse Resume using Gemini or Mock Parser
  public static async parseResume(resumeText: string, apiKey: string): Promise<ResumeData> {
    const ai = this.getClient(apiKey);
    if (!ai) {
      // Mock parsing based on keyword extraction
      const textLower = resumeText.toLowerCase();
      const allSkills = [
        'react', 'angular', 'vue', 'javascript', 'typescript', 'html', 'css', 'tailwind', 'bootstrap',
        'node', 'express', 'nest', 'fastapi', 'python', 'django', 'flask', 'java', 'spring boot', 'spring',
        'c++', 'c#', 'rust', 'go', 'golang', 'sql', 'nosql', 'mongodb', 'postgresql', 'mysql', 'redis',
        'aws', 'docker', 'kubernetes', 'gcp', 'ci/cd', 'git', 'github', 'graphql', 'rest api', 'dsa'
      ];
      
      const foundSkills = allSkills.filter(skill => textLower.includes(skill))
        .map(skill => skill.toUpperCase());
      
      let detectedCourse = 'B.Tech CSE';
      if (textLower.includes('computer science') || textLower.includes('cse')) detectedCourse = 'B.Tech CSE';
      else if (textLower.includes('data science') || textLower.includes('ai & ml')) detectedCourse = 'B.Tech AI & Data Science';
      else if (textLower.includes('bca')) detectedCourse = 'BCA';
      else if (textLower.includes('mca')) detectedCourse = 'MCA';
      else if (textLower.includes('mba')) detectedCourse = 'MBA';
      else if (textLower.includes('bba')) detectedCourse = 'BBA';
      else if (textLower.includes('pharm')) detectedCourse = 'B.Pharm';
      else if (textLower.includes('nursing')) detectedCourse = 'Nursing';
      else if (textLower.includes('law') || textLower.includes('llb') || textLower.includes('llm')) detectedCourse = 'LLB';
      else if (textLower.includes('design') || textLower.includes('ux') || textLower.includes('ui')) detectedCourse = 'UX/UI Design';
      else if (textLower.includes('mbbs')) detectedCourse = 'MBBS';
      else if (textLower.includes('mechanical')) detectedCourse = 'B.Tech Mechanical';
      else if (textLower.includes('civil')) detectedCourse = 'B.Tech Civil';
      else if (textLower.includes('electrical')) detectedCourse = 'B.Tech Electrical';
      else if (textLower.includes('statistics') || textLower.includes('b.sc')) detectedCourse = 'Data Science';

      return {
        skills: foundSkills.length > 0 ? foundSkills : ['JAVASCRIPT', 'REACT', 'NODE.JS', 'SQL', 'DSA'],
        projects: textLower.includes('project') ? ['Personal Portfolio Website', 'E-commerce API Gateway'] : ['Dynamic Web Application Project'],
        experience: textLower.includes('experience') || textLower.includes('work') ? ['Frontend Web Developer Intern'] : ['Fresher / Academic Projects Only'],
        education: textLower.includes('btech') || textLower.includes('engineering') || textLower.includes('computer science') 
          ? ['Bachelor of Technology in Computer Science'] 
          : ['Bachelor of Science / General Graduate'],
        detectedCourse
      };
    }

    try {
      const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const prompt = `
        You are an expert ATS (Applicant Tracking System) and Resume Parser.
        Analyze the following resume text and extract the details strictly in JSON format.
        Do not add any markdown markers or extra text outside of the JSON block.
        
        The JSON structure should be:
        {
          "skills": ["skill1", "skill2", ...],
          "projects": ["project1", "project2", ...],
          "experience": ["experience1", "experience2", ...],
          "education": ["education1", "education2", ...],
          "detectedCourse": "One of these exact course strings if matching: B.Tech CSE, B.Tech AI & Data Science, B.Tech IT, B.Tech Cyber Security, B.Tech Mechanical, B.Tech Civil, B.Tech Electrical, M.Tech, BCA, MCA, BBA, MBA, B.Com, MBBS, Nursing, B.Pharm, BA LLB, LLB, UX/UI Design, B.Sc, M.Sc, BA, Journalism"
        }

        Resume text:
        ${resumeText}
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      let text = response.text().trim();
      
      // Clean markdown if Gemini included it
      if (text.startsWith('```json')) {
        text = text.substring(7, text.length - 3).trim();
      } else if (text.startsWith('```')) {
        text = text.substring(3, text.length - 3).trim();
      }

      return JSON.parse(text) as ResumeData;
    } catch (error) {
      console.error('Error parsing resume with Gemini:', error);
      // Fallback
      return {
        skills: ['JAVASCRIPT', 'REACT', 'NODE.JS', 'DATABASE SYSTEMS'],
        projects: ['Web Project'],
        experience: ['Software Developer Intern'],
        education: ['Bachelor Degree']
      };
    }
  }

  // Word similarity helper using normalized Jaccard overlap
  public static calculateSimilarity(q1: string, q2: string): number {
    const clean = (s: string) => {
      const stops = [
        'what', 'explain', 'difference', 'between', 'describe', 'how', 'does', 'why', 'working', 
        'tell', 'about', 'your', 'concept', 'question', 'answer', 'interview', 'candidate', 
        'briefly', 'detail', 'use', 'case', 'used', 'real', 'world', 'scenario', 'project',
        'build', 'make', 'implement', 'write', 'code', 'function', 'design', 'architecture',
        'can', 'you', 'give', 'me', 'an', 'a', 'the', 'is', 'are', 'was', 'were', 'been', 'has', 'have'
      ];
      return s.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 2 && !stops.includes(w))
        .map(w => w.endsWith('s') ? w.slice(0, -1) : w); // simple plural normalization
    };
    
    const w1 = new Set(clean(q1));
    const w2 = new Set(clean(q2));
    
    if (w1.size === 0 || w2.size === 0) return 0;
    
    const intersection = new Set([...w1].filter(x => w2.has(x)));
    const union = new Set([...w1, ...w2]);
    return intersection.size / union.size;
  }

  // Extract key concept from user answer for context follow-ups
  private static extractKeyConcept(text: string): string {
    const words = text.split(/\s+/).map(w => w.replace(/[^\w]/g, '').trim()).filter(w => w.length > 3);
    const stopwords = [
      'about', 'would', 'could', 'should', 'their', 'there', 'which', 'using', 'where', 'through', 
      'between', 'under', 'while', 'after', 'before', 'first', 'second', 'these', 'those', 'really',
      'built', 'based', 'using', 'project', 'developed', 'system', 'application', 'codebase',
      'react', 'node', 'javascript', 'python', 'django', 'flask', 'simple', 'basic', 'mostly', 'often'
    ];
    const candidates = words.filter(w => !stopwords.includes(w.toLowerCase()));
    return candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : 'the solution you described';
  }

  // Generate Adaptive Interview Question
  public static async generateQuestion(
    role: string,
    company: string,
    course: string,
    history: InterviewMessage[],
    resumeData: ResumeData,
    apiKey: string,
    userAskedHistory: string[] = [],
    weakTopics: string[] = []
  ): Promise<string> {
    const ai = this.getClient(apiKey);

    // Filter historical dialogues
    const qaPairs = [];
    for (let i = 0; i < history.length; i++) {
      if (history[i].sender === 'ai') {
        const nextMsg = history[i + 1];
        qaPairs.push({
          question: history[i].text,
          answer: nextMsg && nextMsg.sender === 'user' ? nextMsg.text : 'No answer given',
          score: nextMsg ? nextMsg.score : undefined,
          feedback: nextMsg ? nextMsg.feedback : undefined
        });
      }
    }

    const currentQuestionNum = qaPairs.length + 1;
    const lastPair = qaPairs[qaPairs.length - 1];
    const isPreviousAnswerWeak = lastPair && lastPair.score !== undefined && lastPair.score < 6;
    const isPreviousAnswerStrong = lastPair && lastPair.score !== undefined && lastPair.score >= 8;
    const isHrRound = role.toLowerCase().includes('hr recruiter') || role.toLowerCase().includes('hr round');

    if (!ai) {
      // Mock mode logic implementing all 7 repetition prevention and adaptive progression steps
      let category = 'general';
      const courseLower = (course || '').toLowerCase();
      
      if (courseLower.includes('cse') || courseLower.includes('it') || courseLower.includes('cyber') || courseLower.includes('data science') || courseLower.includes('ai & ml') || courseLower.includes('bca') || courseLower.includes('mca')) {
        const roleLower = role.toLowerCase();
        if (roleLower.includes('front') || roleLower.includes('react')) category = 'frontend';
        else if (roleLower.includes('back') || roleLower.includes('node') || roleLower.includes('db')) category = 'backend';
        else category = 'engineering';
      } else if (courseLower.includes('mechanical') || courseLower.includes('civil') || courseLower.includes('electrical') || courseLower.includes('m.tech') || courseLower.includes('diploma engineering')) {
        category = 'engineering';
      } else if (courseLower.includes('bba') || courseLower.includes('mba') || courseLower.includes('com') || courseLower.includes('management') || courseLower.includes('business')) {
        category = 'management';
      } else if (courseLower.includes('mbbs') || courseLower.includes('bams') || courseLower.includes('bhms') || courseLower.includes('bds') || courseLower.includes('nursing') || courseLower.includes('physiotherapy') || courseLower.includes('paramedical')) {
        category = 'medical';
      } else if (courseLower.includes('pharm') || courseLower.includes('d.pharm') || courseLower.includes('b.pharm')) {
        category = 'pharmacy';
      } else if (courseLower.includes('llb') || courseLower.includes('llm') || courseLower.includes('law')) {
        category = 'law';
      } else if (courseLower.includes('design') || courseLower.includes('m.des') || courseLower.includes('fashion')) {
        category = 'design';
      } else if (courseLower.includes('aviation') || courseLower.includes('hotel') || courseLower.includes('catering') || courseLower.includes('tourism')) {
        category = 'aviation';
      } else if (courseLower.includes('b.sc') || courseLower.includes('m.sc') || courseLower.includes('math') || courseLower.includes('biotech') || courseLower.includes('microbiology') || courseLower.includes('phd')) {
        category = 'science';
      } else if (courseLower.includes('ba') || courseLower.includes('journalism') || courseLower.includes('mass') || courseLower.includes('arts') || courseLower.includes('social')) {
        category = 'arts';
      }

      const baseQuestionsList = MOCK_QUESTIONS_BY_COURSE[category] || MOCK_QUESTIONS[category] || MOCK_QUESTIONS.general;

      const filterList = (list: string[]) => {
        return list.filter(q => {
          for (const prevQ of userAskedHistory) {
            if (this.calculateSimilarity(q, prevQ) > 0.40) return false;
          }
          return true;
        });
      };

      let generatedQuestion = "";
      
      if (isHrRound) {
        if (currentQuestionNum === 1) {
          generatedQuestion = "Welcome! Let's start with a friendly introduction. Could you tell me about yourself, your background, and your career goals?";
        } else if (currentQuestionNum === 2 && lastPair) {
          const concept = this.extractKeyConcept(lastPair.answer);
          generatedQuestion = `That's interesting. You mentioned '${concept}' in your introduction. What motivated you to choose that direction and how does it fit your aspirations?`;
        } else if (currentQuestionNum === 3) {
          generatedQuestion = "Can you share a scenario from a project or team environment where you faced a major conflict? How did you handle it and what was the outcome?";
        } else if (currentQuestionNum === 4 && lastPair) {
          const concept = this.extractKeyConcept(lastPair.answer);
          generatedQuestion = `Reflecting on that scenario about '${concept}', what did you learn from the experience, and what would you do differently now?`;
        } else {
          generatedQuestion = "Thank you. For our final question: Why should we hire you for this role, and what are your primary strengths and weaknesses?";
        }
      } else {
        if (currentQuestionNum === 1) {
          // Q1: Project Grilling or Easy Conceptual Start
          if (resumeData.projects && resumeData.projects.length > 0) {
            const project = resumeData.projects[0];
            generatedQuestion = `For your project '${project}', what core problem does it solve and what technologies did you use?`;
          } else {
            const skill = resumeData.skills.length > 0 ? resumeData.skills[0] : "JavaScript";
            generatedQuestion = `Can you explain the basic foundation of ${skill} and its key features?`;
          }
        } 
        else if (currentQuestionNum === 2 && lastPair) {
          // Q2: Follow-up on Q1 answer
          const concept = this.extractKeyConcept(lastPair.answer);
          generatedQuestion = `That is clear. In your response you mentioned '${concept}'. Can you explain the performance implications of that and how it handles edge cases?`;
        } 
        else if (currentQuestionNum === 3) {
          // Q3: Target weak areas if any, otherwise Medium Difficulty Skill question
          if (weakTopics && weakTopics.length > 0) {
            const weakConcept = weakTopics[0];
            generatedQuestion = `Let's focus on one of your target improvement areas: ${weakConcept}. How does it work under the hood, and what are its standard design patterns?`;
          } else {
            const filteredConceptQuestions = filterList(baseQuestionsList);
            const candidates = filteredConceptQuestions.length > 0 ? filteredConceptQuestions : baseQuestionsList;
            const startIdx = Math.min(5, candidates.length - 1);
            const offsetIdx = (qaPairs.length * 3) % Math.max(1, candidates.length - startIdx);
            generatedQuestion = candidates[startIdx + offsetIdx];
          }
        } 
        else if (currentQuestionNum === 4 && lastPair) {
          // Q4: Follow-up on Q3 answer
          const concept = this.extractKeyConcept(lastPair.answer);
          generatedQuestion = `Great explanation. Under the hood, what potential scaling bottlenecks or concurrency issues might arise when dealing with '${concept}'?`;
        } 
        else {
          // Q5: Hard scaling / architecture question from templates
          const templates = filterList(MOCK_TEMPLATES);
          const candidates = templates.length > 0 ? templates : MOCK_TEMPLATES;
          const skill = resumeData.skills.length > 1 ? resumeData.skills[1] : (resumeData.skills[0] || "System Architecture");
          const project = resumeData.projects.length > 0 ? resumeData.projects[0] : "your main codebase";
          
          const rawTemplate = candidates[Math.floor(Math.random() * candidates.length)];
          generatedQuestion = rawTemplate
            .replace(/{skill}/g, skill)
            .replace(/{project}/g, project);
        }
      }

      // Check final generated question against history. If still duplicate, fallback to general non-repeated question
      let isDuplicate = false;
      for (const prevQ of userAskedHistory) {
        if (this.calculateSimilarity(generatedQuestion, prevQ) > 0.40) {
          isDuplicate = true;
          break;
        }
      }

      if (isDuplicate) {
        const fallbackList = filterList(MOCK_QUESTIONS.general);
        generatedQuestion = fallbackList.length > 0 ? fallbackList[0] : "Can you explain the design trade-offs of using monolith vs microservices?";
      }

      // Prepend company styling tag for immersion
      if (company && company !== 'Generic') {
        generatedQuestion = `[${company} Interview Round] ${generatedQuestion}`;
      }

      // Adjust slightly if previous answer was weak/strong
      if (isPreviousAnswerWeak) {
        return `Let's dial down the complexity a bit. Can you explain the basic foundation of this: ${generatedQuestion}`;
      } else if (isPreviousAnswerStrong) {
        return `Excellent response. Let's go deeper on this. How would you optimize the efficiency, handle concurrency, or scale this in a real-world scenario? (e.g., related to: ${generatedQuestion})`;
      }

      return generatedQuestion;
    }

    try {
      const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      // 1. Difficulty Progression Builder
      let difficultyInstruction = "";
      if (isHrRound) {
        if (currentQuestionNum === 1) {
          difficultyInstruction = "This is Question 1. Ask a friendly introductory HR question like 'Tell me about yourself and your career aspirations.'";
        } else if (currentQuestionNum === 2) {
          difficultyInstruction = "This is Question 2. Ask an easy conceptual behavioral question following up on their introduction.";
        } else if (currentQuestionNum === 3) {
          difficultyInstruction = "This is Question 3. Ask a medium difficulty behavioral HR question about team collaboration, conflict resolution, or project work.";
        } else if (currentQuestionNum === 4) {
          difficultyInstruction = "This is Question 4. Ask a medium-hard follow-up probing their decision-making in the situation they described in Q3.";
        } else {
          difficultyInstruction = "This is the final Question 5. Ask a classic tough HR interview question like 'Why should we hire you?' or 'What are your key strengths and weaknesses?'";
        }
      } else {
        if (currentQuestionNum === 1) {
          difficultyInstruction = "This is Question 1. Ask an EASY, foundational technical question focused directly on one of their primary resume skills or projects to introduce the interview.";
        } else if (currentQuestionNum === 2) {
          difficultyInstruction = "This is Question 2. Ask an EASY-to-MEDIUM question diving deeper into the answer they gave in Question 1.";
        } else if (currentQuestionNum === 3) {
          difficultyInstruction = "This is Question 3. Ask a MEDIUM difficulty question. This should be a scenario-based design question or ask them to write/explain a function in the playground editor.";
        } else if (currentQuestionNum === 4) {
          difficultyInstruction = "This is Question 4. Ask a MEDIUM-to-HARD question diving deeper into the answer they gave in Question 3.";
        } else {
          difficultyInstruction = "This is the final Question 5. Ask a HARD question focusing on code optimization, scaling, structural trade-offs, or complex debugging scenarios.";
        }
      }

      // 2. Conversation Flow & Grilling Structure
      let structureInstruction = "";
      if (isHrRound) {
        if (currentQuestionNum === 2 && lastPair) {
          structureInstruction = `This is a follow-up. Probe deeper into their self-introduction. Ask them to justify why they want to enter this field, or elaborate on a technical interest they mentioned.`;
        } else if (currentQuestionNum === 4 && lastPair) {
          structureInstruction = `This is a follow-up. Probe their conflict/collaboration scenario. Ask what they learned from that situation or how they would handle it differently now.`;
        } else {
          structureInstruction = `Focus on soft skills, alignment with company values, behavioral integrity, and career goals.`;
        }
      } else {
        if (currentQuestionNum === 2 && lastPair) {
          structureInstruction = `This is a FOLLOW-UP question. Read the candidate's previous answer: "${lastPair.answer}" to the question: "${lastPair.question}". Do NOT start a new topic. Drill down on their previous answer, ask them to clarify a detail, justify a choice, or explain how a concept they mentioned works under the hood.`;
        } else if (currentQuestionNum === 4 && lastPair) {
          structureInstruction = `This is a FOLLOW-UP question. Read the candidate's previous answer: "${lastPair.answer}" to the question: "${lastPair.question}". Probe deeper into their response. Ask about edge cases, scaling limits, or security vulnerabilities of the solution they described.`;
        } else if (resumeData.projects && resumeData.projects.length > 0 && (currentQuestionNum === 1 || currentQuestionNum === 3)) {
          const randomProject = resumeData.projects[Math.floor(Math.random() * resumeData.projects.length)];
          structureInstruction = `Ask a PROJECT-SPECIFIC grilling question focused directly on their resume project: "${randomProject}". Ask about its architecture, the technical problems it solved, why they chose certain databases/libraries, or what challenges they faced implementing it.`;
        } else {
          structureInstruction = "Ask a conceptual skill-based question related to their resume skills.";
        }
      }

      // 3. Adaptive adjustment if last answer was weak
      const adaptiveInstruction = isPreviousAnswerWeak
        ? "The candidate found the last question challenging. You may simplify the wording of your question to help them answer."
        : "";

      let companyPromptModifier = "";
      if (company && company !== 'Generic') {
        if (company.toLowerCase() === 'google') {
          companyPromptModifier = "Apply Google's hiring principles: focus heavily on algorithmic complexity, raw technical depth, structural efficiency, scalability, and code cleanliness. Do not ask simple boilerplate questions.";
        } else if (company.toLowerCase() === 'amazon') {
          companyPromptModifier = "Apply Amazon's Leadership Principles: focus on Customer Obsession, Ownership, Bias for Action, Earn Trust, and Dive Deep. Use behavioral scenario-based grilling.";
        } else {
          companyPromptModifier = `Apply ${company}'s standard hiring style: ask about core fundamentals of OOPs, database structures, web protocols, and basic programming logic. Keep it structured and aligned with services hiring criteria.`;
        }
      }

      let prompt = `
        You are a senior technical interviewer conducting a mock interview for a candidate who is studying/has completed the course: "${course}".
        Target role is "${role}" at the company "${company}".
        
        Candidate's parsed Resume details:
        - Skills: ${resumeData.skills.join(', ')}
        - Key Projects: ${resumeData.projects.join(', ')}
        - Experience: ${resumeData.experience.join(', ')}
        - Education: ${resumeData.education.join(', ')}

        Current Interview History (Questions & Answers with scores):
        ${JSON.stringify(qaPairs, null, 2)}

        INSTRUCTIONS:
        - ${difficultyInstruction}
        - ${structureInstruction}
        - ${adaptiveInstruction}
      `;

      if (companyPromptModifier) {
        prompt += `\n- COMPANY STYLE MODIFIER: ${companyPromptModifier}`;
      }

      if (weakTopics && weakTopics.length > 0 && !isHrRound) {
        prompt += `\n- PREVIOUS WEAK AREAS TO TARGET: The candidate had struggles with these topics in past interviews: ${weakTopics.join(', ')}. If suitable, structure a question evaluating their understanding in these areas to track their progress and see if they have improved.`;
      }

      prompt += `
        RULES:
        1. Keep the question professional, concise, and highly personalized.
        2. Do NOT include any intro like "Sure, here is the question:". Directly output the question text.
        3. Do NOT repeat or rephrase any topics from the previous questions in this session.
      `;

      if (userAskedHistory && userAskedHistory.length > 0) {
        prompt += `\n4. DEDUPLICATION RULE: Do NOT ask any questions semantically similar to these questions that this candidate has already been asked in past interviews:\n${JSON.stringify(userAskedHistory, null, 2)}\nChoose a completely different concept or skill.`;
      }

      let question = '';
      let attempts = 0;
      let isDuplicate = false;
      let finalPrompt = prompt;

      do {
        const result = await model.generateContent(finalPrompt);
        question = result.response.text().trim();
        attempts++;
        isDuplicate = false;

        if (userAskedHistory && userAskedHistory.length > 0) {
          for (const prevQ of userAskedHistory) {
            const sim = this.calculateSimilarity(question, prevQ);
            if (sim > 0.40) {
              isDuplicate = true;
              console.log(`[Deduplication Engine] Rejected semantically similar question: "${question}" (matched with "${prevQ}", similarity: ${sim.toFixed(2)})`);
              break;
            }
          }
        }

        if (isDuplicate && attempts < 3) {
          finalPrompt = prompt + `\nCRITICAL HINT: The generated question was similar to a previously asked question. You MUST select a completely different technical concept or skill area from the resume. Do NOT repeat or rephrase any previous topic.`;
        }
      } while (isDuplicate && attempts < 3);

      return question;
    } catch (e) {
      console.error('Error generating question from Gemini API:', e);
      return 'Could you tell me how you handle state management or data flow in your projects?';
    }
  }

  // Evaluate the Candidate's Answer
  public static async evaluateAnswer(
    question: string,
    answer: string,
    resumeData: ResumeData,
    role: string,
    apiKey: string
  ): Promise<EvaluationResult> {
    const ai = this.getClient(apiKey);
    if (!ai) {
      // Mock evaluation based on word count & keywords
      const wordCount = answer.split(/\s+/).length;
      let scoreIndex = 1; // medium score
      if (wordCount < 6 || answer.toLowerCase().includes("don't know") || answer.toLowerCase().includes("no idea")) {
        scoreIndex = 2; // low score
      } else if (wordCount > 40) {
        scoreIndex = 0; // high score
      }

      const mockEval = MOCK_FEEDBACKS[scoreIndex];
      const sentiments: ('nervous' | 'confident' | 'hesitant' | 'neutral')[] = ['confident', 'neutral', 'hesitant'];
      const randomSentiment = sentiments[wordCount % sentiments.length];

      return {
        score: mockEval.score,
        feedback: mockEval.feedback,
        correctAnswer: mockEval.correctAnswer,
        sentiment: randomSentiment
      };
    }

    try {
      const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const prompt = `
        You are an expert interviewer evaluating a candidate's answer for a "${role}" position.
        
        Question asked: "${question}"
        Candidate's answer: "${answer}"
        Candidate's Skills: ${resumeData.skills.join(', ')}

        Please evaluate this answer and return the results strictly in JSON format.
        Do not add any markdown wrappers or outside text.
        
        JSON Structure:
        {
          "score": 8, // A score from 1 to 10 based on accuracy, depth, and detail.
          "feedback": "Your critique of what they explained well and what detail they missed.",
          "correctAnswer": "A concise, model answer covering key technical aspects that they should have mentioned.",
          "sentiment": "confident" // Choose one: "confident", "nervous", "hesitant", "neutral" based on their speech/writing style.
        }
      `;

      const result = await model.generateContent(prompt);
      let text = result.response.text().trim();
      
      if (text.startsWith('```json')) {
        text = text.substring(7, text.length - 3).trim();
      } else if (text.startsWith('```')) {
        text = text.substring(3, text.length - 3).trim();
      }

      return JSON.parse(text) as EvaluationResult;
    } catch (e) {
      console.error('Error evaluating answer with Gemini:', e);
      return {
        score: 7,
        feedback: 'Your answer contains good points, but could be structured better. Mention the underlying mechanics to score higher.',
        correctAnswer: 'An ideal answer highlights both definition and operational complexities (e.g. O(1) vs O(N) operations).',
        sentiment: 'neutral'
      };
    }
  }

  // Generate Final Report and Learning Roadmap
  public static async generateReport(
    history: { question: string; answer: string; score: number; feedback: string }[],
    resumeData: ResumeData,
    role: string,
    apiKey: string
  ): Promise<FinalReport> {
    const ai = this.getClient(apiKey);
    
    // Calculate basic statistics locally first
    const scores = history.map(h => h.score);
    const avgScore = scores.length > 0 ? (scores.reduce((a, b) => a + b, 0) / scores.length) * 10 : 70;
    
    if (!ai) {
      // Mock Final Report
      const tech = Math.round(avgScore);
      const comm = Math.round(Math.min(100, avgScore + (Math.random() * 15 - 5)));
      const conf = Math.round(Math.min(100, avgScore + (Math.random() * 10 - 5)));
      const gram = Math.round(Math.min(100, avgScore + 5));
      const overall = Math.round((tech + comm + conf + gram) / 4);

      return {
        overallScore: overall,
        technicalScore: tech,
        communicationScore: comm,
        confidenceScore: conf,
        grammarScore: gram,
        strengths: [
          'Strong command of primary language fundamentals.',
          'Good explanation of personal project implementations.'
        ],
        weakTopics: [
          'Needs work on performance tuning and time complexities.',
          'Underlying database index optimization concepts were fuzzy.'
        ],
        roadmap: [
          { topic: 'Data Structures & Algorithms', action: 'Deep dive into Time/Space complexities of HashMaps and trees.', duration: '1 Week' },
          { topic: 'System Design Basics', action: 'Study Caching strategies (Redis) and DB Indexes (B-Trees).', duration: '2 Weeks' },
          { topic: 'Communication & Mocking', action: 'Practice explaining code flows aloud while writing logic.', duration: 'Ongoing' }
        ]
      };
    }

    try {
      const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const prompt = `
        You are a senior hiring manager. Generate a final interview assessment report based on this interview session history.
        Role: "${role}"
        Resume Skills: ${resumeData.skills.join(', ')}

        Interview Transcript Summary (Question, Answer, and Score out of 10):
        ${JSON.stringify(history, null, 2)}

        Generate the evaluation report. Return it strictly in JSON format. Do not use markdown backticks or wrappers.

        JSON Structure:
        {
          "overallScore": 82, // Score from 0 to 100
          "technicalScore": 80, // Score from 0 to 100
          "communicationScore": 85, // Score from 0 to 100
          "confidenceScore": 80, // Score from 0 to 100
          "grammarScore": 90, // Score from 0 to 100
          "strengths": ["Strength 1", "Strength 2"],
          "weakTopics": ["Topic to Improve 1", "Topic to Improve 2"],
          "roadmap": [
            { "topic": "Topic Name", "action": "Specific practice step or resources", "duration": "e.g. 1 week" }
          ]
        }
      `;

      const result = await model.generateContent(prompt);
      let text = result.response.text().trim();
      
      if (text.startsWith('```json')) {
        text = text.substring(7, text.length - 3).trim();
      } else if (text.startsWith('```')) {
        text = text.substring(3, text.length - 3).trim();
      }

      return JSON.parse(text) as FinalReport;
    } catch (e) {
      console.error('Error generating final report with Gemini:', e);
      return {
        overallScore: Math.round(avgScore),
        technicalScore: Math.round(avgScore),
        communicationScore: 80,
        confidenceScore: 75,
        grammarScore: 85,
        strengths: ['Handles basic interview questions effectively.'],
        weakTopics: ['Detailing backend components and data flow models.'],
        roadmap: [
          { topic: 'Database Design', action: 'Revise normalization, indexing, and SQL Joins.', duration: '1 week' }
        ]
      };
    }
  }

  // ATS Resume Analyzer using Gemini or local keyword search
  public static async analyzeATS(
    resumeText: string,
    role: string,
    apiKey: string,
    githubUrl?: string,
    linkedinUrl?: string,
    course?: string
  ): Promise<ATSResult> {
    const ai = this.getClient(apiKey);
    const roleLower = role.toLowerCase();
    
    // Fallback Mock ATS Data
    const getMockATS = (): ATSResult => {
      const textLower = resumeText.toLowerCase();
      
      // Setup keyword matching based on role
      let allKeywords = ['git', 'ci/cd', 'docker', 'unit tests', 'cloud'];
      if (roleLower.includes('front') || roleLower.includes('react') || roleLower.includes('web')) {
        allKeywords = ['react', 'typescript', 'tailwind css', 'redux', 'jest', 'ci/cd', 'git', 'responsive design'];
      } else if (roleLower.includes('back') || roleLower.includes('node') || roleLower.includes('database')) {
        allKeywords = ['node.js', 'sql', 'postgresql', 'redis', 'docker', 'express', 'git', 'ci/cd', 'rest apis'];
      } else if (roleLower.includes('data') || roleLower.includes('analyst')) {
        allKeywords = ['python', 'sql', 'tableau', 'power bi', 'excel', 'pandas', 'statistics', 'data cleansing'];
      } else if (roleLower.includes('product') || roleLower.includes('manager') || roleLower.includes('hr')) {
        allKeywords = ['roadmap', 'agile', 'scrum', 'jira', 'wireframing', 'user stories', 'analytics', 'market research'];
      }

      const missing = allKeywords.filter(keyword => !textLower.includes(keyword));
      const foundCount = allKeywords.length - missing.length;
      const score = Math.round((foundCount / allKeywords.length) * 100);

      const suggestions = [
        `Include target metrics/percentages for your impact (e.g. 'Improved load times by 20%').`,
        `Add missing core keywords: ${missing.slice(0, 3).join(', ')} to rank higher.`,
        `Ensure you explain the scale of databases or traffic handled in your project descriptions.`
      ];

      let githubSuggestions: string[] | undefined = undefined;
      if (githubUrl && githubUrl.trim() !== '') {
        githubSuggestions = [
          "Pin your top 3 projects showcasing relevant tech stack tools (React, Node).",
          "Ensure each project repository contains a clean, professional README.md illustrating installation instructions.",
          "Increase commit activity on GitHub to showcase active codebase progression."
        ];
      }

      let linkedinSuggestions: string[] | undefined = undefined;
      if (linkedinUrl && linkedinUrl.trim() !== '') {
        linkedinSuggestions = [
          `Update your headline to highlight target role keywords (e.g. 'Aspiring ${role} | React & TypeScript').`,
          "Write an about section detailing your technical milestones, coding methodologies, and project achievements.",
          "Add skills recommendations aligned with resume competencies to pass recruiter searches."
        ];
      }

      return {
        score: Math.max(45, score),
        missingKeywords: missing.length > 0 ? missing.map(m => m.toUpperCase()) : ['ADVANCED TESTING', 'DOCKER CONTAINERIZATION'],
        rewriteSuggestions: suggestions,
        githubSuggestions,
        linkedinSuggestions
      };
    };

    if (!ai) {
      // Simulate delay for realism
      await new Promise(resolve => setTimeout(resolve, 800));
      return getMockATS();
    }

    try {
      const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const prompt = `
        You are a professional hiring consultant and ATS (Applicant Tracking System) optimizer.
        Analyze the candidate's resume for the target role: "${role}" and target course/stream: "${course || 'General'}".
        
        Optional Candidate Profile Links:
        - GitHub Profile: ${githubUrl || 'Not provided'}
        - LinkedIn Profile: ${linkedinUrl || 'Not provided'}

        1. Compute an ATS score out of 100.
        2. Identify key industry standard terms/keywords that are missing.
        3. Provide concrete suggestions to improve their resume.
        4. If GitHub or LinkedIn profiles are provided, audit them (or provide standard high-impact tips on what should be added to their GitHub/LinkedIn to target a "${role}" position) and output suggestions under "githubSuggestions" and "linkedinSuggestions".

        Return the result strictly in JSON format. Do not use markdown wrappers.
        
        JSON Structure:
        {
          "score": 75, // Integer from 0 to 100
          "missingKeywords": ["KEYWORD1", "KEYWORD2"],
          "rewriteSuggestions": ["Suggestion 1", "Suggestion 2"],
          "githubSuggestions": ["GitHub Tip 1", "GitHub Tip 2"], // Optional. Return array only if githubUrl is provided
          "linkedinSuggestions": ["LinkedIn Tip 1", "LinkedIn Tip 2"] // Optional. Return array only if linkedinUrl is provided
        }

        Resume content:
        ${resumeText}
      `;

      const result = await model.generateContent(prompt);
      let text = result.response.text().trim();
      
      if (text.startsWith('```json')) {
        text = text.substring(7, text.length - 3).trim();
      } else if (text.startsWith('```')) {
        text = text.substring(3, text.length - 3).trim();
      }

      return JSON.parse(text) as ATSResult;
    } catch (e) {
      console.error('Error scanning ATS with Gemini:', e);
      return getMockATS();
    }
  }

  // Analyze Code Sandbox snippets
  public static async analyzeCode(
    code: string,
    language: string,
    apiKey: string
  ): Promise<{ timeComplexity: string; spaceComplexity: string; suggestions: string[]; refactoredCode: string }> {
    const ai = this.getClient(apiKey);
    
    const getMockAnalysis = () => {
      // Mock code analysis
      return {
        timeComplexity: 'O(N) linear time complexity',
        spaceComplexity: 'O(1) auxiliary space complexity',
        suggestions: [
          'Ensure input bounds and edge cases (empty strings/null arrays) are handled.',
          'Consider replacing loop iterations with a lookup object/hashmap for O(1) reads if scale increases.',
          'Use modern ES6+ array methods or list comprehensions for cleaner syntax.'
        ],
        refactoredCode: language === 'javascript' 
          ? `// Optimized clean version\nfunction solution(input) {\n  if (!input) return "result";\n  // Optimized implementation\n  return "result";\n}`
          : language === 'python'
          ? `# Optimized clean version\ndef solution(input_val):\n    if not input_val:\n        return "result"\n    # Optimized implementation\n    return "result"`
          : `// Optimized clean version\n#include <string>\nusing namespace std;\n\nstring solution(string input) {\n    if (input.empty()) return "result";\n    // Optimized implementation\n    return "result";\n}`
      };
    };

    if (!ai) {
      await new Promise(resolve => setTimeout(resolve, 800));
      return getMockAnalysis();
    }

    try {
      const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const prompt = `
        You are a senior technical interviewer and clean code expert.
        Analyze the following code snippet written in the language "${language}":
        
        \`\`\`${language}
        ${code}
        \`\`\`
        
        Provide:
        1. Time complexity (Big-O).
        2. Space complexity (Big-O).
        3. A list of 2-3 specific suggestions to make it cleaner, safer, or more efficient.
        4. A fully refactored, optimized version of the candidate's code.
        
        Return the result strictly in JSON format. Do not use markdown backticks or wrappers.
        
        JSON Structure:
        {
          "timeComplexity": "O(N) explanation",
          "spaceComplexity": "O(1) explanation",
          "suggestions": ["suggestion 1", "suggestion 2"],
          "refactoredCode": "fully refactored code string"
        }
      `;

      const result = await model.generateContent(prompt);
      let text = result.response.text().trim();
      
      if (text.startsWith('```json')) {
        text = text.substring(7, text.length - 3).trim();
      } else if (text.startsWith('```')) {
        text = text.substring(3, text.length - 3).trim();
      }

      return JSON.parse(text);
    } catch (e) {
      console.error('Error analyzing code with Gemini:', e);
      return getMockAnalysis();
    }
  }
}
