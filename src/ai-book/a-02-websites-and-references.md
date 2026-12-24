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
