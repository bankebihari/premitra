/**
 * FROZEN — the original hardcoded BPSC TRE 4.0 syllabus.
 *
 * This is no longer read by the site. It is kept only as the input to
 * scripts/migrate-syllabus.ts, which copied it into the database the one
 * time it was run. Exams, parts and subjects are now edited at
 * /admin/syllabus, so editing this file changes nothing. Delete it once you
 * are satisfied the migration is complete.
 */

export type ExamPart = {
  id: string;
  part: string;
  name: string;
  questions: number;
  marks: number;
  nature: string;
  scoring: boolean;
  blurb: string;
  topics: string[];
};

/** The three parts of the TRE 4.0 paper. */
export const examParts: ExamPart[] = [
  {
    id: "language",
    part: "Part 1",
    name: "Language (Hindi / English)",
    questions: 30,
    marks: 30,
    nature: "Qualifying only",
    scoring: false,
    blurb:
      "You must clear it, but these marks do not enter the merit list. Clear it comfortably, then stop spending time here.",
    topics: [
      "Vocabulary and word meanings",
      "Idioms and phrases",
      "Error spotting and sentence correction",
      "Grammar fundamentals",
      "Reading comprehension",
    ],
  },
  {
    id: "general-studies",
    part: "Part 2",
    name: "General Studies",
    questions: 40,
    marks: 40,
    nature: "Scoring",
    scoring: true,
    blurb:
      "40 marks that count fully towards merit — over a quarter of your scoring total. Too many candidates treat this as an afterthought.",
    topics: [
      "Mathematics",
      "Reasoning and mental ability",
      "General knowledge",
      "Current affairs",
      "Bihar general knowledge",
      "General science",
      "Geography",
      "History",
      "Indian polity",
    ],
  },
  {
    id: "computer-science",
    part: "Part 3",
    name: "Computer Science (Core Subject)",
    questions: 80,
    marks: 80,
    nature: "High scoring",
    scoring: true,
    blurb:
      "The heart of the paper. 80 of the 120 marks that decide your rank come from here.",
    topics: [],
  },
];

export const MERIT_MARKS = examParts
  .filter((p) => p.scoring)
  .reduce((n, p) => n + p.marks, 0);

/**
 * Computer Science subjects with the question count from each past paper.
 * `weight` is based on TRE 3.0 — the most recent and most predictive.
 */
export type Subject = {
  id: string;
  name: string;
  tre1: number | null;
  tre2: number | null;
  tre3: number | null;
  questions: number;
  weight: number;
  trend: "up" | "down" | "steady";
  blurb: string;
  topics: string[];
};

export const subjects: Subject[] = [
  {
    id: "digital-electronics",
    name: "Digital Electronics & Logic Gates",
    tre1: 14,
    tre2: 10,
    tre3: 16,
    questions: 16,
    weight: 20,
    trend: "up",
    blurb:
      "Joint-largest section and rising — 17.5% in TRE 1.0, 20% in TRE 3.0. One question in five.",
    topics: [
      "Number systems: binary, octal, decimal, hexadecimal and conversion",
      "Codes: ASCII, Unicode, BCD, Gray code, Excess-3",
      "Binary arithmetic, 1's and 2's complement",
      "Boolean algebra laws and De Morgan's theorems",
      "Truth tables and logic gates: AND, OR, NOT, NAND, NOR, XOR, XNOR",
      "Universal gates and gate-level design",
      "K-map simplification, SOP and POS",
      "Combinational circuits: adders, subtractors, multiplexers, demultiplexers",
      "Encoders, decoders and comparators",
      "Flip-flops: SR, JK, D, T",
      "Registers, shift registers and counters",
    ],
  },
  {
    id: "operating-system",
    name: "Operating System",
    tre1: 9,
    tre2: 16,
    tre3: 16,
    questions: 16,
    weight: 20,
    trend: "up",
    blurb:
      "Consistently one of the two heaviest sections, and 20% in both TRE 2.0 and 3.0.",
    topics: [
      "Functions, types and structure of an operating system",
      "Process states, PCB and context switching",
      "CPU scheduling: FCFS, SJF, SRTF, Round Robin, Priority",
      "Deadlock: conditions, prevention, avoidance, Banker's algorithm",
      "Process synchronisation, critical section, semaphores",
      "Memory management: contiguous allocation, paging, segmentation",
      "Virtual memory and page replacement: FIFO, LRU, Optimal",
      "Thrashing and working set",
      "File systems, directory structure and allocation methods",
      "Disk scheduling: FCFS, SSTF, SCAN, C-SCAN, LOOK",
      "Windows and Linux basics, common commands",
    ],
  },
  {
    id: "computer-organization",
    name: "Computer Organization & Architecture",
    tre1: 6,
    tre2: 2,
    tre3: 10,
    questions: 10,
    weight: 12.5,
    trend: "up",
    blurb:
      "The sharpest riser: 2 questions in TRE 2.0, 10 in TRE 3.0. Do not treat this as a minor topic.",
    topics: [
      "Von Neumann architecture and stored program concept",
      "CPU organisation: ALU, control unit, registers",
      "Instruction format, instruction cycle and addressing modes",
      "Micro-operations and micro-programmed control",
      "Bus structure: data, address, control",
      "Memory hierarchy and locality of reference",
      "Cache memory and mapping techniques",
      "Interrupts and interrupt handling",
      "I/O techniques: programmed, interrupt-driven, DMA",
      "Pipelining and RISC vs CISC",
    ],
  },
  {
    id: "data-structures",
    name: "Data Structures & Algorithms",
    tre1: 6,
    tre2: 6,
    tre3: 7,
    questions: 7,
    weight: 8.75,
    trend: "steady",
    blurb: "Remarkably stable across all three papers. Reliable, predictable marks.",
    topics: [
      "Arrays, strings and matrices",
      "Stack, operations and applications (postfix, recursion)",
      "Queue, circular queue, priority queue, deque",
      "Linked lists: singly, doubly, circular",
      "Trees, binary tree, BST and traversals",
      "Graphs, representations, BFS and DFS",
      "Searching: linear and binary",
      "Sorting: bubble, selection, insertion, merge, quick, heap",
      "Time and space complexity, Big-O notation",
      "Hashing and collision resolution",
    ],
  },
  {
    id: "ai-iot",
    name: "IoT & Artificial Intelligence",
    tre1: 6,
    tre2: 3,
    tre3: 7,
    questions: 7,
    weight: 8.75,
    trend: "up",
    blurb:
      "Growing every cycle and the section most candidates under-prepare. Easy marks if you do the reading.",
    topics: [
      "Introduction to AI, applications and branches",
      "Machine learning: supervised, unsupervised, reinforcement",
      "Neural networks and deep learning basics",
      "Expert systems and knowledge representation",
      "Natural language processing and computer vision",
      "IoT architecture, sensors and actuators",
      "IoT applications and smart devices",
      "Cloud computing: IaaS, PaaS, SaaS",
      "Big data and analytics basics",
      "Robotics and automation overview",
    ],
  },
  {
    id: "computer-networks",
    name: "Computer Networks",
    tre1: 6,
    tre2: 6,
    tre3: 6,
    questions: 6,
    weight: 7.5,
    trend: "steady",
    blurb: "Exactly 6 questions in all three papers. The most predictable section of all.",
    topics: [
      "Network types: LAN, MAN, WAN, PAN",
      "Topologies and their trade-offs",
      "Transmission media: guided and unguided",
      "OSI reference model, all seven layers",
      "TCP/IP model and comparison with OSI",
      "Devices: hub, switch, bridge, router, gateway, modem",
      "IP addressing, classes, IPv4 vs IPv6, subnetting",
      "Protocols: HTTP, HTTPS, FTP, SMTP, DNS, DHCP, TCP, UDP",
      "Switching techniques and error detection",
      "Network security basics and firewalls",
    ],
  },
  {
    id: "software-engineering",
    name: "Software Engineering",
    tre1: 6,
    tre2: 4,
    tre3: 6,
    questions: 6,
    weight: 7.5,
    trend: "steady",
    blurb: "Definition-heavy and highly scoring once the process models are memorised.",
    topics: [
      "Software characteristics and the software crisis",
      "SDLC phases",
      "Process models: Waterfall, Spiral, Prototype, Incremental, Agile",
      "Requirement analysis and SRS",
      "Design concepts: coupling, cohesion, modularity",
      "DFD and data dictionary",
      "Testing: unit, integration, system, acceptance",
      "Black box vs white box testing",
      "Software maintenance and quality assurance",
      "Cost estimation and COCOMO",
    ],
  },
  {
    id: "dbms",
    name: "DBMS",
    tre1: 7,
    tre2: 5,
    tre3: 5,
    questions: 5,
    weight: 6.25,
    trend: "steady",
    blurb: "Slightly down from TRE 1.0 but still guaranteed marks. SQL and normalisation dominate.",
    topics: [
      "File system vs DBMS and DBMS advantages",
      "Data models: hierarchical, network, relational",
      "ER model: entities, attributes, relationships",
      "Relational model, tables, tuples, domains",
      "Keys: primary, candidate, foreign, composite, super",
      "Functional dependency and normalisation: 1NF, 2NF, 3NF, BCNF",
      "SQL: DDL, DML, DCL, TCL",
      "Joins, aggregate functions, GROUP BY, HAVING",
      "Transactions, ACID properties, concurrency control",
      "Indexing basics",
    ],
  },
  {
    id: "web-internet",
    name: "Web Technology & Internet Concepts",
    tre1: 4,
    tre2: 7,
    tre3: 4,
    questions: 4,
    weight: 5,
    trend: "steady",
    blurb: "Spiked to 7 in TRE 2.0, back to 4. Small but very quick to revise.",
    topics: [
      "Internet, intranet, extranet and WWW",
      "Browsers, search engines and URL structure",
      "Web servers, hosting, domain names and DNS",
      "HTML: structure, tags, tables, forms, lists",
      "CSS basics and styling",
      "JavaScript fundamentals",
      "Static vs dynamic websites",
      "Email protocols and working",
      "Cybersecurity basics: threats, malware, firewalls",
      "Cryptography basics and the IT Act",
    ],
  },
  {
    id: "ecommerce-multimedia",
    name: "E-Commerce & Multimedia",
    tre1: 3,
    tre2: null,
    tre3: 3,
    questions: 3,
    weight: 3.75,
    trend: "steady",
    blurb: "The smallest section — but with no negative marking, 3 marks is still 3 marks.",
    topics: [
      "E-commerce types: B2B, B2C, C2C, C2B",
      "E-payment systems, digital wallets, UPI",
      "E-governance and Digital India",
      "E-commerce security, digital signature, SSL",
      "Multimedia components: text, audio, image, video, animation",
      "Image formats: JPEG, PNG, GIF, BMP",
      "Audio and video formats and compression",
      "Multimedia authoring tools",
      "Raster vs vector graphics",
      "Multimedia in education",
    ],
  },
  {
    id: "fundamentals-hardware",
    name: "Computer Fundamentals & Hardware",
    tre1: 8,
    tre2: 8,
    tre3: null,
    questions: 0,
    weight: 0,
    trend: "down",
    blurb:
      "8 questions in TRE 1.0 and 2.0, absent from the TRE 3.0 breakdown — likely folded into other sections. Still in the official TRE 4.0 syllabus, so cover it, but do not lead with it.",
    topics: [
      "History and generations of computers",
      "Classification of computers",
      "Block diagram: CPU, ALU, control unit, memory",
      "Input and output devices",
      "Memory hierarchy: registers, cache, RAM, ROM",
      "Types of RAM and ROM",
      "Storage: HDD, SSD, optical, flash",
      "Motherboard, ports, buses and expansion slots",
      "Units of measurement and conversions",
    ],
  },
  {
    id: "programming-translators",
    name: "Programming Concepts & Translators",
    tre1: 5,
    tre2: 3,
    tre3: null,
    questions: 0,
    weight: 0,
    trend: "down",
    blurb:
      "Declining across papers and absent from the TRE 3.0 breakdown, but explicitly listed in the TRE 4.0 syllabus. Revise it late rather than early.",
    topics: [
      "Algorithms, flowcharts and pseudocode",
      "Generations of programming languages",
      "Compiler, interpreter and assembler",
      "Phases of a compiler",
      "Linker, loader and debugger",
      "C basics: data types, operators, control structures",
      "Loops, arrays, functions and pointers",
      "OOP: class, object, inheritance, polymorphism, encapsulation, abstraction",
      "C++ and Python basics",
    ],
  },
  {
    id: "maths-foundations",
    name: "Mathematical Foundations",
    tre1: null,
    tre2: null,
    tre3: null,
    questions: 0,
    weight: 0,
    trend: "steady",
    blurb:
      "Listed in the TRE 4.0 syllabus but not broken out in any past-paper analysis. Cover the basics so nothing surprises you.",
    topics: [
      "Set theory and operations",
      "Relations and functions",
      "Probability basics",
      "Statistics: mean, median, mode, standard deviation",
      "Matrices and determinants",
    ],
  },
];

/** Subjects that actually appeared in the most recent paper, heaviest first. */
export const scoredSubjects = subjects
  .filter((s) => s.weight > 0)
  .sort((a, b) => b.weight - a.weight);

/** In the TRE 4.0 syllabus but not in the latest question breakdown. */
export const supportingSubjects = subjects.filter((s) => s.weight === 0);

export const syllabusMeta = {
  totalQuestions: examParts.reduce((n, p) => n + p.questions, 0),
  totalMarks: examParts.reduce((n, p) => n + p.marks, 0),
  meritMarks: MERIT_MARKS,
  csQuestions: 80,
  totalSubjects: subjects.length,
  scoredSubjects: scoredSubjects.length,
  totalTopics: subjects.reduce((n, s) => n + s.topics.length, 0),
};

/** Year-on-year comparison shown on the exam-pattern page. */
export const treVersions = [
  { id: "tre1", label: "TRE 1.0", key: "tre1" as const },
  { id: "tre2", label: "TRE 2.0", key: "tre2" as const },
  { id: "tre3", label: "TRE 3.0", key: "tre3" as const },
];

export const trendInsights = [
  {
    direction: "up" as const,
    title: "Digital Electronics is growing",
    detail: "14 questions in TRE 1.0 → 16 in TRE 3.0. From 17.5% to 20% of the CS paper.",
  },
  {
    direction: "up" as const,
    title: "Computer Organization jumped hard",
    detail: "Just 2 questions in TRE 2.0, then 10 in TRE 3.0. The biggest single swing in the data.",
  },
  {
    direction: "up" as const,
    title: "IoT & AI keeps rising",
    detail: "3 → 7 questions. The newest area and the one most candidates skip.",
  },
  {
    direction: "steady" as const,
    title: "Operating System stays on top",
    detail: "16 questions in both TRE 2.0 and TRE 3.0. Never below 11% in any paper.",
  },
  {
    direction: "down" as const,
    title: "Computer Fundamentals is fading",
    detail: "8 questions in TRE 1.0 and 2.0, absent from the TRE 3.0 breakdown.",
  },
];

/**
 * Honest note about the source data: the published TRE 2.0 table lists 13 rows
 * that add up to 76, not the 80 it claims. Rather than invent four questions to
 * balance it, the discrepancy is shown to the student.
 */
export const dataCaveat =
  "These figures come from published analysis of past TRE papers, not from an official BPSC document. The TRE 2.0 breakdown in particular does not add up cleanly to 80 in its published form. Treat all of it as a guide to where marks cluster, not as an official blueprint.";

export function getSubject(id: string) {
  return subjects.find((s) => s.id === id);
}
