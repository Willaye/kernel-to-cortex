# Appendix B: Websites and References

This appendix lists the websites, documentation and books that are worth keeping open while you study and work. They are grouped by topic, from data science to research papers. Websites for the rest of the stack are in Appendix B of Volume 1. Each entry has the name of the site, its address and one line on what it is good for.

Always start with the **official documentation** of a tool. It is written by the people who build the tool, it matches the latest version, and it is what senior engineers read first. Tutorials, videos and blog posts are useful for a second explanation, but they go out of date quickly. When a tutorial and the official docs disagree, trust the docs.

Addresses change over time. If a link no longer works, search for the site's name and the word "docs".

## Data science

| Website | Address | What it is good for |
|---|---|---|
| NumPy documentation | https://numpy.org/doc/stable/ | Arrays, broadcasting and the maths functions behind most AI code. |
| pandas documentation | https://pandas.pydata.org/docs/ | Loading, cleaning and analysing tables of data in Python. |
| Matplotlib | https://matplotlib.org | The standard Python plotting library. |
| Jupyter | https://jupyter.org | Notebooks that mix code, charts and notes. |
| Google Colab | https://colab.research.google.com | Free notebooks in the browser, with GPU access. |
| Kaggle Learn | https://www.kaggle.com/learn | Short free courses on pandas, machine learning and SQL. |
| Python Data Science Handbook | https://jakevdp.github.io/PythonDataScienceHandbook/ | Free book by Jake VanderPlas on NumPy, pandas, Matplotlib and scikit-learn. |
| Streamlit | https://docs.streamlit.io | Turn a Python script into a data web app. |
| Seeing Theory | https://seeing-theory.brown.edu | Visual introduction to probability and statistics. |
| Khan Academy: Statistics | https://www.khanacademy.org/math/statistics-probability | Free lessons on statistics and probability. |
| 3Blue1Brown | https://www.3blue1brown.com | Animated explanations of linear algebra, calculus and neural networks. |

## AI and machine learning

| Website | Address | What it is good for |
|---|---|---|
| Machine Learning Specialization | https://www.coursera.org/specializations/machine-learning-introduction | Andrew Ng's beginner course on the core ideas of machine learning. |
| DeepLearning.AI | https://www.deeplearning.ai | Courses on deep learning, LLMs, RAG and agents, many of them short and free. |
| Google Machine Learning Crash Course | https://developers.google.com/machine-learning/crash-course | A fast, practical introduction to machine learning. |
| fast.ai | https://course.fast.ai | Practical Deep Learning for Coders, a free top-down course. |
| Neural Networks: Zero to Hero | https://karpathy.ai/zero-to-hero.html | Andrej Karpathy's videos that build neural networks and a GPT from scratch. |
| Stanford CS224N | https://web.stanford.edu/class/cs224n/ | Natural language processing with deep learning. |
| Hugging Face Learn | https://huggingface.co/learn | Free courses on LLMs, agents, diffusion and more. |
| Dive into Deep Learning | https://d2l.ai | Free interactive book with code in PyTorch. |
| Mathematics for Machine Learning | https://mml-book.github.io | Free book on the linear algebra, calculus and probability behind ML. |
| The Illustrated Transformer | https://jalammar.github.io/illustrated-transformer/ | Jay Alammar's famous picture-based explanation of transformers. |
| Simon Willison's blog | https://simonwillison.net | Daily notes on using LLMs in practice, including prompt injection. |
| arXiv | https://arxiv.org | Free research papers; most AI papers appear here first. |
| Paper: Attention Is All You Need | https://arxiv.org/abs/1706.03762 | The 2017 paper that introduced the transformer. |
| Paper: GPT-3 | https://arxiv.org/abs/2005.14165 | "Language Models are Few-Shot Learners", which showed in-context learning at scale. |
| Paper: InstructGPT | https://arxiv.org/abs/2203.02155 | Training models to follow instructions with human feedback (RLHF). |
| Paper: Chain-of-Thought | https://arxiv.org/abs/2201.11903 | Why asking a model to reason step by step improves answers. |
| Paper: RAG | https://arxiv.org/abs/2005.11401 | The original retrieval-augmented generation paper. |
| Paper: ReAct | https://arxiv.org/abs/2210.03629 | Combining reasoning and tool use, the base of many agents. |
| Paper: LoRA | https://arxiv.org/abs/2106.09685 | Low-rank adaptation, the common way to fine-tune large models cheaply. |
| scikit-learn | https://scikit-learn.org/stable/ | Classic machine learning in Python, with an excellent user guide. |
| PyTorch documentation | https://pytorch.org/docs/stable/ | Tensors, autograd, modules and the rest of PyTorch. |
| PyTorch tutorials | https://pytorch.org/tutorials/ | Official step-by-step PyTorch tutorials. |
| Hugging Face Hub | https://huggingface.co | Thousands of open models, datasets and demo apps. |
| Hugging Face Transformers | https://huggingface.co/docs/transformers | Loading and running pre-trained models in Python. |
| Hugging Face PEFT | https://huggingface.co/docs/peft | Fine-tuning large models with LoRA and similar methods. |
| Sentence Transformers | https://www.sbert.net | Creating text embeddings for search and RAG. |
| OpenAI API docs | https://platform.openai.com/docs | Models, the Responses API, tool calling, embeddings and pricing. |
| OpenAI Cookbook | https://cookbook.openai.com | Example code for common tasks with the OpenAI API. |
| Claude docs (Anthropic) | https://docs.claude.com | The Claude API, tool use and Anthropic's prompt engineering guide. |
| Gemini API (Google AI for Developers) | https://ai.google.dev | Google's Gemini models and API. |
| Ollama | https://ollama.com | Running open models on your own computer with one command. |
| vLLM | https://docs.vllm.ai | Serving open models fast on GPU servers. |
| LangChain docs | https://docs.langchain.com | Building LLM apps and agents with LangChain and LangGraph. |
| LlamaIndex | https://docs.llamaindex.ai | Connecting LLMs to your own data for RAG. |
| Vercel AI SDK | https://ai-sdk.dev | Streaming chat, tool calls and structured output in TypeScript. |
| Model Context Protocol | https://modelcontextprotocol.io | The open standard for connecting AI apps to tools and data. |
| Prompt Engineering Guide | https://www.promptingguide.ai | Prompting techniques explained with examples. |
| Langfuse | https://langfuse.com/docs | Tracing, evaluation and prompt management for LLM apps. |

## History of AI: original papers and reports

These are the original sources for Chapter 12. All are free to read online at the address given. They are listed in date order. Reading the first pages of a few of them is the best way to see how the people who built AI thought about it at the time.

| Website | Address | What it is good for |
|---|---|---|
| Turing, "Computing Machinery and Intelligence" (1950) | https://doi.org/10.1093/mind/LIX.236.433 | The imitation game, Lady Lovelace's objection and the "child machine". |
| IBM press release on the Georgetown-IBM demo (1954) | https://aclanthology.org/www.mt-archive.info/IBM-1954.pdf | How the first machine translation demo was announced. |
| Hutchins, "The first public demonstration of machine translation" (2004) | https://open.unive.it/hitrade/books/HutchinsFirst.pdf | A historian's account of what the 1954 system could really do. |
| The Dartmouth proposal (1955) | http://jmc.stanford.edu/articles/dartmouth/dartmouth.pdf | The document that introduced the term "artificial intelligence". |
| Rosenblatt's perceptron at Cornell | https://news.cornell.edu/stories/2019/09/professors-perceptron-paved-way-ai-60-years-too-soon | The story of the Mark I Perceptron and the 1958 press reaction. |
| The Lighthill report (1973) | https://www.aiai.ed.ac.uk/events/lighthill1973/ | The report behind the UK's first AI winter, with the televised debate. |
| Hopfield, "Neural networks and physical systems with emergent collective computational abilities" (1982) | https://doi.org/10.1073/pnas.79.8.2554 | The associative memory network of section 12.6. |
| Krizhevsky, Sutskever and Hinton, AlexNet (2012) | https://papers.nips.cc/paper/4824-imagenet-classification-with-deep-convolutional-neural-networks | The paper that started the deep learning era. |
| Bahdanau, Cho and Bengio, attention for translation (2014) | https://arxiv.org/abs/1409.0473 | The first attention mechanism, three years before the transformer. |
| Kaplan and colleagues, "Scaling Laws for Neural Language Models" (2020) | https://arxiv.org/abs/2001.08361 | How loss falls predictably with size, data and compute. |
| Sutton, "The Bitter Lesson" (2019) | http://www.incompleteideas.net/IncIdeas/BitterLesson.html | A one-page essay on why general methods that scale win. |
| Nobel Prize in Physics 2024 | https://www.nobelprize.org/prizes/physics/2024/press-release/ | Why Hopfield and Hinton were honoured, with free background papers. |
| ACM Turing Award 2024 (Barto and Sutton) | https://www.acm.org/media-center/2025/march/turing-award-2024 | The history of reinforcement learning in one press release. |
| DeepSeek-R1 paper (2025) | https://arxiv.org/abs/2501.12948 | How an open reasoning model was trained with reinforcement learning. |
| EU AI Act implementation timeline | https://ai-act-service-desk.ec.europa.eu/en/ai-act/eu-ai-act-implementation-timeline | The official dates when each part of the law applies. |
| Stanford AI Index | https://hai.stanford.edu/ai-index | A yearly report with data on research, cost, adoption and policy. |

> **Note:** Many AI papers are also shared on ResearchGate and Academia.edu. Prefer the publisher's page or arXiv when you cite a paper, because those addresses are stable and show the official version. Read papers to learn the ideas, and always explain them in your own words with a citation; do not copy text or figures into your own teaching material without permission.

## The brain and neuroscience: sources for Part V

The original papers and trusted sites behind Chapters 13 to 17. Papers are given by their DOI address, which always points to the official version.

| Website | Address | What it is good for |
|---|---|---|
| Neuronal Dynamics, by Wulfram Gerstner and colleagues | https://neuronaldynamics.epfl.ch/online/ | Free online book on neuron models, from integrate-and-fire to networks, with Python exercises. |
| BrainFacts.org | https://www.brainfacts.org | Plain-language articles on the brain from the Society for Neuroscience. |
| Nobel Prize 1906: Golgi and Cajal | https://www.nobelprize.org/prizes/medicine/1906/summary/ | The structure of the nervous system and the neuron doctrine debate. |
| Hodgkin and Huxley, "A quantitative description of membrane current" (1952) | https://doi.org/10.1113/jphysiol.1952.sp004764 | The equations of the action potential simulated in Chapter 14. |
| Nobel Prize 1963: Eccles, Hodgkin and Huxley | https://www.nobelprize.org/prizes/medicine/1963/summary/ | How nerve cells fire and pass signals on. |
| Nobel Prize 1981: Sperry, Hubel and Wiesel | https://www.nobelprize.org/prizes/medicine/1981/press-release/ | Split-brain research and how the visual cortex processes images. |
| Nobel Prize 2000: Carlsson, Greengard and Kandel | https://www.nobelprize.org/prizes/medicine/2000/summary/ | Signal transmission and the molecular basis of memory. |
| Rao and Ballard, predictive coding in the visual cortex (1999) | https://doi.org/10.1038/nn0199_79 | The model behind the predictive-coding section of Chapter 16. |
| Beggs and Plenz, "Neuronal avalanches in neocortical circuits" (2003) | https://doi.org/10.1523/JNEUROSCI.23-35-11167.2003 | The first evidence for criticality in cortex. |
| Quiroga and colleagues, invariant visual representation by single neurons (2005) | https://doi.org/10.1038/nature03687 | The "Jennifer Aniston neuron" study. |
| Hochberg and colleagues, BrainGate (2006) | https://doi.org/10.1038/nature04970 | The first BrainGate participant controlling a cursor by thought. |
| Hinton, "The Forward-Forward Algorithm" (2022) | https://arxiv.org/abs/2212.13345 | Training a network without backpropagation, as in Chapter 17. |
| Human Brain Project: what was achieved | https://www.humanbrainproject.eu/en/follow-hbp/news/2023/09/28/human-brain-project-ends-what-has-been-achieved/ | The official summary of the EU's ten-year brain project. |
| snnTorch documentation | https://snntorch.readthedocs.io | Training spiking neural networks in PyTorch. |

## Books for further reading

For books, the first column gives the title and author. The address is the book's own website where one exists, otherwise the publisher's site.

| Website | Address | What it is good for |
|---|---|---|
| Python for Data Analysis, by Wes McKinney | https://wesmckinney.com/book/ | pandas explained by its creator. Free online. |
| Hands-On Machine Learning with Scikit-Learn, Keras and TensorFlow, by Aurélien Géron | https://www.oreilly.com | A practical, code-first path through machine learning and deep learning. |
| An Introduction to Statistical Learning, by Gareth James, Daniela Witten, Trevor Hastie and Robert Tibshirani | https://www.statlearning.com | The ideas behind classic machine learning, gently. Free online. |
| Deep Learning, by Ian Goodfellow, Yoshua Bengio and Aaron Courville | https://www.deeplearningbook.org | The mathematical foundations of deep learning. Free online. |
| Understanding Deep Learning, by Simon J. D. Prince | https://udlbook.github.io/udlbook/ | A modern, clearly illustrated deep learning textbook. Free online. |
| Build a Large Language Model (From Scratch), by Sebastian Raschka | https://www.manning.com | Code a small GPT-style model step by step in PyTorch. |
| AI Engineering, by Chip Huyen | https://www.oreilly.com | Building real applications on top of foundation models. |
| Hands-On Large Language Models, by Jay Alammar and Maarten Grootendorst | https://www.oreilly.com | Visual, practical guide to how LLMs work and how to use them. |
| Artificial Intelligence: A Modern Approach, by Stuart Russell and Peter Norvig | https://aima.cs.berkeley.edu | The standard broad textbook on AI. |
| Machines Who Think, by Pamela McCorduck | https://www.routledge.com | A classic history of AI, based on interviews with its founders. |
| Genius Makers, by Cade Metz | https://www.penguinrandomhouse.com | The story of the deep learning pioneers and the companies that hired them. |
| Architects of Intelligence, by Martin Ford | https://www.packtpub.com | Interviews with leading AI researchers about the past and future of the field. |
