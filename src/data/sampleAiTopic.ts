import type { StudyPack } from '../types/learnova';

export const SAMPLE_AI_STUDY_PACK: StudyPack = {
  id: 'sample-ai-fundamentals',
  topic: 'Artificial Intelligence',
  difficulty: 'Intermediate',
  language: 'English',
  sourceType: 'concept',
  bookmarked: true,
  isSampleDemo: true,
  notes: {
    introduction:
      'Artificial Intelligence (AI) is the branch of computer science focused on building systems capable of performing tasks that typically require human intelligence—such as perception, reasoning, learning from experience, language understanding, and decision-making.',
    definitions: [
      {
        term: 'Artificial Intelligence (AI)',
        definition:
          'The broad field of creating machines and software that perceive environments, reason over information, and act to achieve goals.',
      },
      {
        term: 'Machine Learning (ML)',
        definition:
          'A subset of AI in which algorithms improve their performance automatically by learning patterns from data rather than following hard-coded rules.',
      },
      {
        term: 'Neural Network',
        definition:
          'A computational model inspired by biological neurons consisting of interconnected layers of weighted nodes that learn hierarchical representations.',
      },
      {
        term: 'Supervised Learning',
        definition:
          'Training a model on labeled input-output pairs so it can accurately predict outcomes for unseen inputs.',
      },
    ],
    importantConcepts: [
      {
        title: 'Narrow AI vs. General AI',
        detail:
          'Narrow AI excels at a single specific task (like speech recognition or chess), whereas Artificial General Intelligence (AGI) remains a theoretical system matching human adaptability across domains.',
      },
      {
        title: 'Training vs. Inference',
        detail:
          'Training adjusts model weights using optimization (such as gradient descent) on large datasets; inference uses the frozen trained model to make real-time predictions.',
      },
      {
        title: 'Generalization & Overfitting',
        detail:
          'A reliable model generalizes patterns to new test data instead of memorizing training noise (overfitting) or failing to capture underlying trends (underfitting).',
      },
    ],
    subtopics: [
      {
        title: 'Machine Learning Paradigms',
        summary: 'Supervised learning (labeled data), unsupervised learning (clustering/patterns), and reinforcement learning (trial-and-error rewards).',
      },
      {
        title: 'Deep Learning & Transformers',
        summary: 'Multi-layer neural architectures and self-attention mechanisms powering modern computer vision and large language models.',
      },
      {
        title: 'AI Ethics & Alignment',
        summary: 'Fairness, transparency, bias mitigation, privacy, and ensuring autonomous systems behave safely according to human intent.',
      },
    ],
    keyPoints: [
      'AI is the umbrella discipline; Machine Learning and Deep Learning are progressively specialized subsets inside it.',
      'Data quality directly governs model reliability—biased or noisy training data produces flawed predictions.',
      'Reinforcement learning agents learn optimal policies by maximizing cumulative rewards through environment interaction.',
      'Evaluation requires separating training, validation, and test datasets to measure true generalization.',
    ],
    advantages: [
      'Automates repetitive cognitive workflows at massive scale and speed.',
      'Detects subtle multivariate patterns in medical imaging, finance, and climate data beyond manual inspection.',
      'Enables personalized education, accessibility tools (speech-to-text, translation), and adaptive tutoring.',
    ],
    disadvantages: [
      'High computational energy cost for training frontier deep learning models.',
      'Black-box neural architectures can lack interpretability without explainability tools.',
      'Risk of amplifying historical dataset biases or generating confident hallucinations if ungrounded.',
    ],
    realWorldExamples: [
      {
        title: 'Medical Diagnostic Imaging',
        scenario:
          'Convolutional neural networks analyze chest X-rays and retinal scans to flag early signs of disease alongside radiologists.',
      },
      {
        title: 'Adaptive Language Translation',
        scenario:
          'Transformer models map context across full sentences to translate lectures and study notes in real time.',
      },
    ],
    applications: [
      'Healthcare triage & drug discovery',
      'Autonomous navigation & robotics',
      'Intelligent tutoring & adaptive quizzes',
      'Fraud detection & cybersecurity monitoring',
    ],
    terminology: [
      { term: 'Epoch', meaning: 'One complete pass through the entire training dataset.' },
      { term: 'Loss Function', meaning: 'Mathematical measure of how far model predictions are from target values.' },
      { term: 'Token', meaning: 'Sub-word or character chunk processed by language models.' },
      { term: 'Gradient Descent', meaning: 'Iterative optimization algorithm that updates weights to minimize loss.' },
    ],
    importantQuestions: [
      'How do supervised, unsupervised, and reinforcement learning differ in feedback signals?',
      'Why does overfitting hurt real-world accuracy despite high training scores?',
      'What role does self-attention play in Transformer architectures compared to RNNs?',
    ],
    summary:
      'Artificial Intelligence combines search, probabilistic reasoning, and data-driven Machine Learning to solve complex problems. Mastering AI requires understanding how data representations, optimization, generalization, and ethical safeguards work together.',
  },
  mindMap: {
    centralTopic: 'Artificial Intelligence',
    nodes: [
      {
        id: 'root',
        label: 'Artificial Intelligence',
        category: 'root',
        description:
          'Umbrella science of building intelligent agents that perceive, reason, learn, and act effectively in complex environments.',
        example: 'Voice assistants, diagnostic classifiers, and adaptive learning tutors.',
      },
      {
        id: 'ml',
        label: 'Machine Learning',
        category: 'branch',
        parentId: 'root',
        description:
          'Algorithms that learn statistical patterns directly from data rather than relying on manually authored if-else rules.',
        example: 'Predicting house prices from historical square footage and location features.',
      },
      {
        id: 'ml-sup',
        label: 'Supervised Learning',
        category: 'subtopic',
        parentId: 'ml',
        description:
          'Learns a mapping from inputs to known target labels using annotated datasets for classification and regression.',
        example: 'Email spam filtering trained on emails labeled Spam or Not Spam.',
      },
      {
        id: 'ml-unsup',
        label: 'Unsupervised Learning',
        category: 'subtopic',
        parentId: 'ml',
        description:
          'Discovers hidden clusters, structures, or anomalies in unlabeled datasets without predefined answers.',
        example: 'Grouping learners by study habits using k-means clustering.',
      },
      {
        id: 'ml-rl',
        label: 'Reinforcement Learning',
        category: 'subtopic',
        parentId: 'ml',
        description:
          'An agent explores an environment, takes actions, and receives positive or negative rewards to learn an optimal policy.',
        example: 'Game-playing agents mastering Go or robotic arm grasping.',
      },
      {
        id: 'dl',
        label: 'Deep Learning',
        category: 'branch',
        parentId: 'root',
        description:
          'Multi-layered neural networks capable of automatically extracting hierarchical features from raw images, audio, and text.',
        example: 'Recognizing handwritten digits or transcribing spoken audio.',
      },
      {
        id: 'dl-nn',
        label: 'Neural Networks',
        category: 'concept',
        parentId: 'dl',
        description:
          'Interconnected layers of artificial neurons applying weighted sums and nonlinear activation functions.',
        example: 'Feedforward MLP classifying tabular student performance metrics.',
      },
      {
        id: 'dl-trans',
        label: 'Transformers & LLMs',
        category: 'concept',
        parentId: 'dl',
        description:
          'Neural architectures using self-attention to weigh relationships between all tokens in parallel.',
        example: 'Generating structured study notes and answering contextual student doubts.',
      },
      {
        id: 'eval',
        label: 'Evaluation & Ethics',
        category: 'branch',
        parentId: 'root',
        description:
          'Measuring generalization on unseen data while safeguarding fairness, privacy, and explainability.',
        example: 'Using a held-out test set and auditing model predictions across demographic groups.',
      },
      {
        id: 'eval-overfit',
        label: 'Overfitting vs. Generalization',
        category: 'subtopic',
        parentId: 'eval',
        description:
          'Balancing model complexity so patterns transfer reliably to new real-world inputs without memorizing noise.',
        example: 'Applying regularization or early stopping when validation loss rises.',
      },
    ],
  },
  quizQuestions: [
    {
      id: 'ai-q1',
      question: 'Which learning paradigm trains an AI agent through trial-and-error interactions using rewards and penalties rather than static labeled examples?',
      options: [
        'Supervised Learning',
        'Reinforcement Learning',
        'Unsupervised Clustering',
        'Rule-Based Expert Systems',
      ],
      correctIndex: 1,
      conceptTag: 'Reinforcement Learning',
      difficulty: 'Intermediate',
      correctExplanation:
        'Reinforcement Learning trains an agent by letting it take actions in an environment and receive numerical reward or penalty signals, gradually optimizing a decision policy.',
      underlyingConcept:
        'Unlike supervised datasets with fixed right answers, sequential decision problems rely on delayed environmental feedback to learn long-term strategies.',
      optionExplanations: [
        'Supervised Learning requires pre-labeled input-output pairs for every training example rather than dynamic reward feedback.',
        'Correct! Reinforcement Learning optimizes an agent’s policy by maximizing cumulative rewards from trial-and-error environment interactions.',
        'Unsupervised Clustering groups unlabeled data by similarity without reward signals or action sequences.',
        'Rule-Based Expert Systems rely on manually written deterministic rules rather than learning from rewards.',
      ],
      example:
        'A delivery robot receives +10 points for reaching a charging dock safely and -5 points for bumping into obstacles, improving its path over episodes.',
      relatedConcepts: ['Markov Decision Process', 'Policy Optimization', 'Reward Function'],
      hints: [
        'Think about how a game-playing agent improves by winning or losing points.',
        'This paradigm relies on an environment, actions, and a reward signal.',
        'For example, training a robot to walk by rewarding forward balance and penalizing falls.',
      ],
      sourceRef: { type: 'ai_supplement', label: 'Sample Topic: Artificial Intelligence — ML Paradigms' },
    },
    {
      id: 'ai-q2',
      question: 'What happens when a machine learning model achieves 99% accuracy on its training data but only 62% accuracy on unseen test data?',
      options: [
        'Underfitting',
        'Overfitting',
        'Data Augmentation',
        'Feature Scaling',
      ],
      correctIndex: 1,
      conceptTag: 'Generalization & Overfitting',
      difficulty: 'Intermediate',
      correctExplanation:
        'Overfitting occurs when a model has too much capacity or trains too long, memorizing random noise in the training set instead of learning patterns that generalize to new data.',
      underlyingConcept:
        'The goal of machine learning is generalization—performing accurately on future unseen inputs, verified via held-out validation and test splits.',
      optionExplanations: [
        'Underfitting produces poor accuracy on both training and test sets because the model is too simple to capture patterns.',
        'Correct! Overfitting is characterized by near-perfect training performance paired with poor generalization on unseen test data.',
        'Data Augmentation is a technique that expands training variety to reduce overfitting, not a failure state.',
        'Feature Scaling normalizes numerical input ranges during preprocessing and does not describe training-vs-test divergence.',
      ],
      example:
        'A student memorizes exact phrasing of 20 practice problems without understanding the math, failing when numbers change on the real exam.',
      relatedConcepts: ['Regularization', 'Validation Split', 'Bias-Variance Tradeoff'],
      hints: [
        'Notice the huge gap between training score (99%) and unseen test score (62%).',
        'The model memorized specific training quirks instead of general rules.',
        'Like memorizing answers to a mock sheet rather than learning the underlying concept.',
      ],
      sourceRef: { type: 'ai_supplement', label: 'Sample Topic: Artificial Intelligence — Evaluation' },
    },
    {
      id: 'ai-q3',
      question: 'In a Transformer-based language model, what is the primary purpose of the self-attention mechanism?',
      options: [
        'To compress images into fixed 8-bit grayscale matrices',
        'To weigh how strongly each token relates to every other token in a sequence',
        'To delete punctuation before storing text in a SQL database',
        'To convert floating-point weights into binary logic gates',
      ],
      correctIndex: 1,
      conceptTag: 'Transformers & LLMs',
      difficulty: 'Intermediate',
      correctExplanation:
        'Self-attention computes relevance scores between every pair of tokens in an input sequence, allowing the model to resolve long-range context (such as which noun a pronoun refers to) in parallel.',
      underlyingConcept:
        'Unlike sequential RNNs that process one word at a time, self-attention connects distant words directly for richer contextual understanding.',
      optionExplanations: [
        'Image compression into grayscale matrices is a basic preprocessing step unrelated to Transformer attention.',
        'Correct! Self-attention dynamically calculates contextual relationships across all tokens in a sequence simultaneously.',
        'Deleting punctuation for SQL storage is data cleaning, not a neural attention computation.',
        'Converting weights to binary logic gates describes hardware quantization concepts rather than self-attention.',
      ],
      example:
        'In "The trophy did not fit in the suitcase because it was too big," self-attention links "it" strongly to "trophy."',
      relatedConcepts: ['Query-Key-Value Vectors', 'Positional Encoding', 'Large Language Models'],
      hints: [
        'Think about how a model knows what the word "it" refers to in a long sentence.',
        'This mechanism compares words across a sequence to capture context.',
        'For example, connecting a pronoun at the end of a paragraph to a noun at the beginning.',
      ],
      sourceRef: { type: 'ai_supplement', label: 'Sample Topic: Artificial Intelligence — Deep Learning' },
    },
    {
      id: 'ai-q4',
      question: 'Which statement accurately describes the hierarchical relationship between Artificial Intelligence, Machine Learning, and Deep Learning?',
      options: [
        'Deep Learning contains Machine Learning, which contains Artificial Intelligence',
        'Machine Learning and Artificial Intelligence are completely unrelated fields',
        'Artificial Intelligence is the broadest field, containing Machine Learning, which contains Deep Learning',
        'Deep Learning replaced Machine Learning and no longer uses neural networks',
      ],
      correctIndex: 2,
      conceptTag: 'AI Hierarchy',
      difficulty: 'Beginner',
      correctExplanation:
        'Artificial Intelligence is the overarching discipline; Machine Learning is a subset of AI using data-driven algorithms; and Deep Learning is a specialized subset of Machine Learning built on multi-layer neural networks.',
      underlyingConcept:
        'Every Deep Learning system is a Machine Learning system and an AI system, but not every AI system uses Machine Learning (e.g., classical search or logic planners).',
      optionExplanations: [
        'This reverses the hierarchy—Deep Learning is the narrowest specialized subset, not the outer container.',
        'Machine Learning is one of the central subfields within Artificial Intelligence, not unrelated.',
        'Correct! AI > Machine Learning > Deep Learning forms concentric nested subsets from broadest goal to specific multi-layer neural methods.',
        'Deep Learning is built directly on multi-layer neural networks and remains part of Machine Learning.',
      ],
      example:
        'A rule-based chess opening book is AI without ML; a decision tree is ML without Deep Learning; a 50-layer ResNet is Deep Learning.',
      relatedConcepts: ['Concentric Subsets', 'Symbolic AI', 'Representation Learning'],
      hints: [
        'Picture three nested circles from largest general concept to most specific technique.',
        'Multi-layer neural networks are a specialized kind of data-driven learning.',
        'Think: Umbrella discipline → Data-driven learning → Multi-layer neural networks.',
      ],
      sourceRef: { type: 'ai_supplement', label: 'Sample Topic: Artificial Intelligence — Foundations' },
    },
    {
      id: 'ai-q5',
      question: 'During neural network training, what role does Gradient Descent play?',
      options: [
        'It iteratively updates network weights in the direction that reduces prediction error (loss)',
        'It randomly deletes half of the training dataset before every epoch',
        'It translates Python source code directly into HTML templates',
        'It prevents users from querying a deployed model via an API',
      ],
      correctIndex: 0,
      conceptTag: 'Neural Network Optimization',
      difficulty: 'Intermediate',
      correctExplanation:
        'Gradient Descent computes the slope (gradient) of the loss function with respect to each weight and nudges weights in the opposite direction to steadily minimize prediction error.',
      underlyingConcept:
        'Paired with backpropagation, gradient descent allows networks with millions of parameters to learn accurate mappings automatically.',
      optionExplanations: [
        'Correct! Gradient Descent uses partial derivatives of the loss function to adjust weights step-by-step toward lower error.',
        'Deleting half the dataset every epoch would discard valuable training information; dropout temporarily deactivates neurons, not data.',
        'Python-to-HTML translation is unrelated to mathematical optimization in neural networks.',
        'API rate-limiting or authentication controls access, whereas gradient descent optimizes model parameters during training.',
      ],
      example:
        'Like walking downhill in fog by checking the steepest downward slope under your feet until you reach the lowest valley (minimum loss).',
      relatedConcepts: ['Backpropagation', 'Learning Rate', 'Loss Function'],
      hints: [
        'Think about minimizing a loss or error curve.',
        'It uses the slope (derivative) of the error to step toward a lower value.',
        'Imagine stepping downhill toward the bottom of a valley by following the downward slope.',
      ],
      sourceRef: { type: 'ai_supplement', label: 'Sample Topic: Artificial Intelligence — Optimization' },
    },
  ],
  flashcards: [
    {
      id: 'fc-1',
      front: 'What distinguishes Supervised Learning from Unsupervised Learning?',
      back: 'Supervised Learning trains on labeled input-output pairs (e.g., spam vs. ham), whereas Unsupervised Learning discovers hidden clusters or structures in unlabeled data.',
      conceptTag: 'ML Paradigms',
      status: 'new',
    },
    {
      id: 'fc-2',
      front: 'What is Overfitting and how do you detect it?',
      back: 'Overfitting occurs when a model memorizes training noise, achieving very high training accuracy but poor accuracy on unseen validation/test data.',
      conceptTag: 'Generalization',
      status: 'new',
    },
    {
      id: 'fc-3',
      front: 'What is Backpropagation?',
      back: 'An algorithm that propagates prediction error backward through neural network layers using the chain rule to compute gradients for weight updates.',
      conceptTag: 'Neural Networks',
      status: 'new',
    },
    {
      id: 'fc-4',
      front: 'Why are Transformers effective for language and sequence tasks?',
      back: 'Their self-attention mechanism evaluates relationships between all tokens in parallel, capturing long-range context efficiently.',
      conceptTag: 'Transformers',
      status: 'new',
    },
    {
      id: 'fc-5',
      front: 'What is the difference between Training and Inference?',
      back: 'Training optimizes model weights on datasets to minimize loss; Inference runs the trained model on new inputs to produce predictions.',
      conceptTag: 'ML Lifecycle',
      status: 'new',
    },
  ],
  competitiveQuestions: [
    {
      id: 'comp-ai-1',
      question: 'In a k-means clustering algorithm with n data points, k clusters, d dimensions, and i iterations, what is the standard time complexity?',
      options: ['O(n · k · d · i)', 'O(n² · log k)', 'O(k! · d)', 'O(n + d)'],
      correctIndex: 0,
      conceptTag: 'Unsupervised Learning Complexity',
      difficulty: 'Advanced',
      correctExplanation: 'Each of the i iterations computes distances from all n points (in d dimensions) to k centroids, giving O(n · k · d · i).',
      underlyingConcept: 'Lloyd’s algorithm scales linearly with dataset size n and iteration count i.',
      optionExplanations: [
        'Correct! Computing d-dimensional distances for n points across k centroids for i iterations yields O(n · k · d · i).',
        'k-means does not compute all-pairs O(n²) distances.',
        'Factorial k! complexity does not apply to Lloyd’s greedy assignment-update loop.',
        'O(n + d) ignores both cluster count k and iteration count i.',
      ],
      example: 'With 10,000 points, 5 clusters, 20 features, and 15 iterations, distance ops scale proportionally to 10,000 × 5 × 20 × 15.',
      relatedConcepts: ['Lloyd’s Algorithm', 'Centroid Update', 'Time Complexity'],
      hints: [
        'Count the nested loops inside one iteration of k-means.',
        'Every point checks its distance to every centroid across d coordinates.',
        'Multiply points × clusters × dimensions × iterations.',
      ],
      examOrTrack: 'GATE',
      subject: 'Artificial Intelligence & ML',
      isAiGeneratedPractice: true,
      practiceNotice: 'AI-generated practice question modeled for GATE conceptual rigor (not an official past paper question).',
    },
  ],
  interviewQuestions: [
    {
      id: 'int-ai-1',
      track: 'Artificial Intelligence',
      question: 'How would you diagnose and fix a classifier that has 98% training accuracy but 64% validation accuracy?',
      difficulty: 'Intermediate',
      idealAnswer:
        'This indicates high variance (overfitting). First verify there is no data leakage and check class balance. To fix it, gather more representative training data, simplify model capacity, apply L2/L1 regularization or dropout, use data augmentation, and enable early stopping based on validation loss.',
      keyTakeaways: [
        'Name the core issue immediately: high variance / overfitting.',
        'Check data quality & distribution mismatch before tuning hyperparameters.',
        'List concrete remedies: regularization, early stopping, dropout, more data.',
      ],
      followUpProbe: 'How would your approach change if both training and validation accuracy were stuck at 64%?',
    },
  ],
};
