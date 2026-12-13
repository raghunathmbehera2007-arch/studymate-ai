import type {
  ActivityItem,
  DoubtThread,
  QuestionBankItem,
  QuizAttempt,
  SmartNote,
  StudyResource,
  StudySubject,
  StudyTask,
  UserProfile,
} from '../types'

const today = new Date()
const isoDaysAgo = (days: number) => {
  const d = new Date(today)
  d.setDate(d.getDate() - days)
  return d.toISOString()
}
const dateDaysFromNow = (days: number) => {
  const d = new Date(today)
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

export const DEMO_USERS: UserProfile[] = [
  {
    uid: 'demo-student-1',
    name: 'Aarav Sharma',
    email: 'student@studymate.ai',
    role: 'student',
    targetCourse: 'B.Tech Computer Science & Engineering',
    bio: 'Focused on Algorithms, Quantum Mechanics, and Linear Algebra. Aiming for top honors.',
    dailyGoalHours: 4,
    totalStudyHours: 38.5,
    streakDays: 9,
    status: 'active',
    notificationsEnabled: true,
    weeklyDigestEnabled: true,
    createdAt: isoDaysAgo(24),
  },
  {
    uid: 'demo-admin-1',
    name: 'Dr. Meera Nair',
    email: 'admin@studymate.ai',
    role: 'admin',
    targetCourse: 'Academic Platform Director',
    bio: 'Curating high-yield study resources and verified question banks for STUDYMATE AI learners.',
    dailyGoalHours: 2,
    totalStudyHours: 14,
    streakDays: 14,
    status: 'active',
    notificationsEnabled: true,
    weeklyDigestEnabled: true,
    createdAt: isoDaysAgo(60),
  },
  {
    uid: 'demo-student-2',
    name: 'Priya Patel',
    email: 'priya.patel@university.edu',
    role: 'student',
    targetCourse: 'Pre-Med & Molecular Biology',
    bio: 'Mastering organic synthesis, cellular respiration, and biostatistics.',
    dailyGoalHours: 5,
    totalStudyHours: 46.0,
    streakDays: 12,
    status: 'active',
    notificationsEnabled: true,
    weeklyDigestEnabled: false,
    createdAt: isoDaysAgo(18),
  },
]

export const SEED_QUESTION_BANK: QuestionBankItem[] = [
  {
    id: 'qb-1',
    subject: 'Computer Science',
    unit: 'Unit 1: Algorithms & Complexity',
    marks: 10,
    difficulty: 'Hard',
    question:
      'Explain Dijkstra’s shortest path algorithm and analyze its time complexity using a binary min-heap vs. an adjacency matrix. Why does it fail with negative edge weights?',
    modelAnswer:
      'Dijkstra’s algorithm greedily selects the unvisited vertex with minimum tentative distance and relaxes its outgoing edges. With an adjacency matrix, selecting the minimum takes O(V) per step -> O(V²). With an adjacency list + binary min-heap, each edge relaxation takes O(log V) -> O((V + E) log V). It fails on negative edges because once a vertex is marked finalized, a later negative edge could offer a shorter path, violating the greedy invariant.',
    createdBy: 'admin@studymate.ai',
    createdAt: isoDaysAgo(10),
  },
  {
    id: 'qb-2',
    subject: 'Computer Science',
    unit: 'Unit 2: Operating Systems',
    marks: 5,
    difficulty: 'Medium',
    question:
      'Differentiate between paging and segmentation in virtual memory management, highlighting internal vs. external fragmentation.',
    modelAnswer:
      'Paging divides memory into fixed-size frames and logical memory into equal-sized pages, eliminating external fragmentation while leaving minor internal fragmentation in the last page. Segmentation divides memory into variable-sized logical units (code, stack, heap), avoiding internal fragmentation but introducing external fragmentation.',
    createdBy: 'admin@studymate.ai',
    createdAt: isoDaysAgo(9),
  },
  {
    id: 'qb-3',
    subject: 'Physics',
    unit: 'Unit 1: Electromagnetism',
    marks: 5,
    difficulty: 'Medium',
    question:
      'State Gauss’s Law in electrostatics and derive the electric field due to an infinitely long uniformly charged straight wire.',
    modelAnswer:
      'Gauss’s Law states Φ_E = ∮ E · dA = q_enc / ε₀. Choosing a coaxial cylindrical Gaussian surface of radius r and length L: E(2πrL) = λL / ε₀, yielding E = λ / (2πε₀r) radially outward.',
    createdBy: 'admin@studymate.ai',
    createdAt: isoDaysAgo(8),
  },
  {
    id: 'qb-4',
    subject: 'Mathematics',
    unit: 'Unit 3: Linear Algebra',
    marks: 2,
    difficulty: 'Easy',
    question:
      'What are eigenvalues and eigenvectors of a square matrix A, and what does a zero eigenvalue imply about invertibility?',
    modelAnswer:
      'For A v = λ v with v ≠ 0, λ is an eigenvalue and v is an eigenvector. If λ = 0 is an eigenvalue, det(A) = 0, meaning A is singular and non-invertible.',
    createdBy: 'admin@studymate.ai',
    createdAt: isoDaysAgo(7),
  },
  {
    id: 'qb-5',
    subject: 'Biology',
    unit: 'Unit 2: Cellular Energetics',
    marks: 10,
    difficulty: 'Medium',
    question:
      'Trace the net ATP, NADH, and FADH₂ yield across Glycolysis, the Citric Acid Cycle, and Oxidative Phosphorylation in aerobic respiration.',
    modelAnswer:
      'Glycolysis yields 2 net ATP + 2 NADH. Pyruvate oxidation produces 2 NADH. The Citric Acid Cycle yields 2 ATP (GTP), 6 NADH, and 2 FADH₂ per glucose. Oxidative phosphorylation uses the proton motive force via ATP synthase to generate ~26–28 ATP, totaling ~30–32 ATP per glucose.',
    createdBy: 'admin@studymate.ai',
    createdAt: isoDaysAgo(5),
  },
]

export const SEED_RESOURCES: StudyResource[] = [
  {
    id: 'res-1',
    title: 'Asymptotic Notation & Graph Algorithms Cheat Sheet',
    subject: 'Computer Science',
    type: 'Formula Sheet',
    description:
      'Master Big-O, Omega, Theta bounds, BFS/DFS traversals, Dijkstra, Bellman-Ford, and Dynamic Programming recurrence patterns.',
    content:
      'Asymptotic analysis evaluates algorithm growth as input size n approaches infinity. Big-O gives an upper bound, Omega gives a lower bound, and Theta gives a tight bound. Breadth-First Search (BFS) uses a queue and runs in O(V + E) to find unweighted shortest paths. Depth-First Search (DFS) uses recursion or a stack for cycle detection and topological sorting. Dynamic Programming solves problems exhibiting optimal substructure and overlapping subproblems via memoization or tabulation.',
    published: true,
    uploadedBy: 'Dr. Meera Nair',
    createdAt: isoDaysAgo(12),
  },
  {
    id: 'res-2',
    title: 'Thermodynamics & Entropy Core Principles',
    subject: 'Physics',
    type: 'PDF Guide',
    description:
      'Concise guide to Zeroth, First, Second Laws of Thermodynamics, Carnot efficiency, and Gibbs free energy.',
    content:
      'The First Law of Thermodynamics expresses conservation of energy: ΔU = Q - W. The Second Law states that the total entropy of an isolated system never decreases over time. A Carnot engine operating between hot reservoir T_H and cold reservoir T_C achieves maximum theoretical efficiency η = 1 - T_C / T_H. Gibbs free energy G = H - TS predicts spontaneity at constant temperature and pressure: reactions with ΔG < 0 are spontaneous.',
    published: true,
    uploadedBy: 'Dr. Meera Nair',
    createdAt: isoDaysAgo(7),
  },
  {
    id: 'res-3',
    title: 'Eigenvalues, Diagonalization & SVD Primer',
    subject: 'Mathematics',
    type: 'Revision Pack',
    description:
      'Essential linear algebra theorems, characteristic polynomials, orthogonal matrices, and singular value decomposition.',
    content:
      'A square matrix A has eigenvalue λ when det(A - λI) = 0. If A has n linearly independent eigenvectors, it is diagonalizable as A = PDP⁻¹. Real symmetric matrices always have real eigenvalues and orthogonal eigenvectors. Singular Value Decomposition generalizes diagonalization to any m×n matrix as A = UΣVᵀ.',
    published: true,
    uploadedBy: 'Dr. Meera Nair',
    createdAt: isoDaysAgo(4),
  },
]

export function createSeedSubjects(userId: string): StudySubject[] {
  return [
    {
      id: `subj-cs-${userId}`,
      userId,
      name: 'Computer Science',
      color: '#8B5CF6',
      targetHours: 20,
      completedHours: 15,
      chapters: [
        { id: 'ch-1', title: 'Asymptotic Complexity & Recurrences', completed: true },
        { id: 'ch-2', title: 'Trees, Heaps & Hash Tables', completed: true },
        { id: 'ch-3', title: 'Graph Traversals & Shortest Paths', completed: true },
        { id: 'ch-4', title: 'Dynamic Programming Patterns', completed: false },
      ],
    },
    {
      id: `subj-math-${userId}`,
      userId,
      name: 'Mathematics',
      color: '#38BDF8',
      targetHours: 16,
      completedHours: 11.5,
      chapters: [
        { id: 'ch-5', title: 'Vector Spaces & Linear Independence', completed: true },
        { id: 'ch-6', title: 'Eigenvalues & Diagonalization', completed: true },
        { id: 'ch-7', title: 'Multivariable Gradient & Integrals', completed: false },
      ],
    },
    {
      id: `subj-phy-${userId}`,
      userId,
      name: 'Physics',
      color: '#F472B6',
      targetHours: 15,
      completedHours: 12,
      chapters: [
        { id: 'ch-8', title: 'Electrostatics & Gauss Law', completed: true },
        { id: 'ch-9', title: 'Laws of Thermodynamics', completed: true },
        { id: 'ch-10', title: 'Wave Optics & Interference', completed: false },
      ],
    },
  ]
}

export function createSeedTasks(userId: string): StudyTask[] {
  return [
    {
      id: `task-1-${userId}`,
      userId,
      title: 'Solve 5 Dynamic Programming Knapsack Variants',
      subject: 'Computer Science',
      date: dateDaysFromNow(0),
      timeSlot: '18:00',
      durationHours: 1.5,
      deadline: dateDaysFromNow(1),
      priority: 'High',
      completed: false,
      createdAt: isoDaysAgo(2),
    },
    {
      id: `task-2-${userId}`,
      userId,
      title: 'Review Carnot Cycle & Entropy Derivation',
      subject: 'Physics',
      date: dateDaysFromNow(0),
      timeSlot: '20:00',
      durationHours: 1.0,
      deadline: dateDaysFromNow(2),
      priority: 'Medium',
      completed: false,
      createdAt: isoDaysAgo(1),
    },
    {
      id: `task-3-${userId}`,
      userId,
      title: 'Diagonalization Practice Problem Set',
      subject: 'Mathematics',
      date: dateDaysFromNow(1),
      timeSlot: '09:30',
      durationHours: 1.5,
      deadline: dateDaysFromNow(3),
      priority: 'Medium',
      completed: true,
      createdAt: isoDaysAgo(3),
    },
  ]
}

export function createSeedNotes(userId: string): SmartNote[] {
  return [
    {
      id: `note-1-${userId}`,
      userId,
      title: 'Graph Algorithms & Shortest Paths Summary',
      subject: 'Computer Science',
      fileName: 'lecture_06_graphs.pdf',
      pageCount: 12,
      rawExcerpt:
        'Graphs model pairwise relationships using vertices V and edges E. BFS explores level by level in O(V+E)...',
      summary:
        'Graph traversal algorithms systematically explore vertices and edges to uncover connectivity, topological ordering, and minimum-cost paths. Selecting between BFS, DFS, Dijkstra, and Bellman-Ford depends on edge weights and graph structure.',
      importantPoints: [
        'BFS runs in O(V + E) using a FIFO queue and guarantees shortest paths on unweighted graphs.',
        'DFS uses O(V + E) time and detects cycles, connected components, and strongly connected components.',
        'Dijkstra’s algorithm handles non-negative weights in O((V + E) log V) with a binary heap.',
        'Bellman-Ford detects negative-weight cycles in O(VE) time.',
      ],
      keyDefinitions: [
        {
          term: 'Topological Sort',
          definition: 'A linear ordering of vertices in a Directed Acyclic Graph (DAG) such that every directed edge u -> v places u before v.',
        },
        {
          term: 'Edge Relaxation',
          definition: 'Updating the best known distance to vertex v if passing through u yields a strictly shorter path.',
        },
      ],
      studyTips: [
        'Draw small 5-node graphs by hand to trace Dijkstra priority queue updates.',
        'Always verify whether a graph is directed and weighted before choosing an algorithm.',
      ],
      mode: 'preview',
      createdAt: isoDaysAgo(2),
    },
  ]
}

export function createSeedQuizzes(userId: string): QuizAttempt[] {
  return [
    {
      id: `quiz-1-${userId}`,
      userId,
      title: 'Algorithms & Complexity Check',
      subject: 'Computer Science',
      difficulty: 'Medium',
      totalQuestions: 5,
      correctAnswers: 4,
      scorePercent: 80,
      durationSeconds: 210,
      questions: [],
      selectedAnswers: {},
      createdAt: isoDaysAgo(3),
    },
    {
      id: `quiz-2-${userId}`,
      userId,
      title: 'Thermodynamics Quick Sprint',
      subject: 'Physics',
      difficulty: 'Easy',
      totalQuestions: 5,
      correctAnswers: 5,
      scorePercent: 100,
      durationSeconds: 165,
      questions: [],
      selectedAnswers: {},
      createdAt: isoDaysAgo(1),
    },
  ]
}

export function createSeedDoubtThreads(userId: string): DoubtThread[] {
  return [
    {
      id: `thread-1-${userId}`,
      userId,
      title: 'Why does Dijkstra fail with negative edges?',
      subject: 'Computer Science',
      depth: 'step-by-step',
      interactionId: null,
      updatedAt: isoDaysAgo(1),
      messages: [
        {
          id: 'm-1',
          role: 'user',
          content: 'Why does Dijkstra’s algorithm fail when edges have negative weights?',
          timestamp: isoDaysAgo(1),
        },
        {
          id: 'm-2',
          role: 'assistant',
          mode: 'preview',
          timestamp: isoDaysAgo(1),
          content: [
            '### 1. Simple Explanation',
            'Dijkstra assumes that once you pick the closest unvisited node, you have already found the cheapest way to reach it—because adding more positive edges can only increase distance. Negative edges break that promise!',
            '',
            '### 2. Step-by-Step Counterexample',
            '1. Suppose node `S` connects to `A` (cost `2`) and `B` (cost `5`).',
            '2. Dijkstra picks `A` first (cost `2`) and marks `A` **finalized**.',
            '3. Later, it explores `B` (cost `5`), which has an edge `B -> A` with cost `-10`.',
            '4. The true shortest path `S -> B -> A` costs `5 + (-10) = -5`, which is much better than `2`, but `A` was already locked!',
            '',
            '### 3. Key Takeaway',
            '> Use **Bellman-Ford** whenever negative edge weights may appear.',
          ].join('\n'),
        },
      ],
    },
  ]
}

export function createSeedActivities(userId: string): ActivityItem[] {
  return [
    {
      id: `act-1-${userId}`,
      userId,
      type: 'quiz',
      title: 'Completed Thermodynamics Quick Sprint',
      detail: 'Scored 100% (5/5) in 2m 45s',
      timestamp: isoDaysAgo(1),
    },
    {
      id: `act-2-${userId}`,
      userId,
      type: 'doubt',
      title: 'Solved AI Doubt in Computer Science',
      detail: 'Why does Dijkstra fail with negative edges?',
      timestamp: isoDaysAgo(1),
    },
    {
      id: `act-3-${userId}`,
      userId,
      type: 'note',
      title: 'Summarized lecture_06_graphs.pdf',
      detail: 'Generated 4 key points & 2 definitions',
      timestamp: isoDaysAgo(2),
    },
    {
      id: `act-4-${userId}`,
      userId,
      type: 'planner',
      title: 'Completed Diagonalization Problem Set',
      detail: '+1.5 hrs logged in Mathematics',
      timestamp: isoDaysAgo(3),
    },
  ]
}
