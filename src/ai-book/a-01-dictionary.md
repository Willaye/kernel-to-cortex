# Appendix A: A–Z Dictionary of AI Terms

This dictionary collects the main terms from all 17 chapters in one place. Use it when you meet a word you have forgotten, when you revise for an interview, or when you prepare a lesson. Each row gives the term, a one-sentence meaning in plain English, a tiny example and the chapter numbers where the term is taught. Chapters after "Vol. 1:" are in Volume 1, *Full-Stack Engineering*. Read the meaning first, then go to the first chapter listed for the full story. Inside each letter, terms are sorted alphabetically and capital letters are ignored.

## A

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| A/B test | An experiment that shows two versions to different users and measures which works better. | Half see a red button, half see a blue one | 9, 10 |
| Action potential (spike) | A brief, all-or-none voltage pulse that a neuron sends down its axon. | About 1 to 2 ms, peaking near +30 to +40 mV | 14 |
| Activation function | A function applied to a neuron's output so the network can learn curved patterns. | `torch.relu(x)` | 4 |
| Adam / AdamW | Popular optimisers that adjust the step size for each weight during training. | `torch.optim.AdamW(model.parameters(), lr=3e-4)` | 4 |
| Adapter | A small part that connects one interface to another, such as a Socket.IO Redis adapter or a LoRA adapter. | `io.adapter(createAdapter(pub, sub))` | 9; Vol. 1: 25, 50 |
| Agent | An LLM program that decides which tools to call, in a loop, until it reaches a goal. | A support agent that looks up an order, then issues a refund | 8 |
| Agent loop | The cycle of think, call a tool, read the result and repeat that every agent runs. | `while not done: step()` | 8 |
| AI winter | A period when interest and funding in AI dropped after big promises failed. | The late 1970s and late 1980s | 2, 12 |
| ANN search | Approximate nearest neighbour search: finding similar vectors fast by giving up a little accuracy. | An HNSW index in pgvector | 7 |
| Artificial intelligence | The field of making computers do tasks that normally need human thinking. | Scam message detection in ScamShield AI | 2 |
| Attention | A mechanism that lets each token look at other tokens and decide which matter most. | Self-attention in a transformer | 4, 5 |
| Autoencoder | A neural network that learns to compress data and rebuild it. | Finding unusual transactions by high rebuild error | 11 |
| Autograd | PyTorch's system that works out gradients for you automatically. | `loss.backward()` | 4 |
| Axon | The single long output cable of a neuron that carries spikes away from the cell body. | A motor axon running from the spinal cord to a foot | 14 |

## B

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Backpropagation | The method that sends the error backwards through a network to work out each weight's gradient. | `loss.backward()` | 2, 4 |
| Backpropagation history | The story of backprop: Linnainmaa 1970, Werbos 1974, Rumelhart, Hinton and Williams 1986. | Solving XOR with a hidden layer | 12 |
| Bag of words | Turning text into word counts and ignoring word order. | `CountVectorizer()` | 3 |
| Base model | An LLM trained only to predict the next token, before instruction tuning. | `Llama-3-8B` without `-Instruct` | 5 |
| Baseline | A simple first result that better models must beat. | Always predict "not scam" | 3; Vol. 1: 61 |
| Batch | A group of training examples processed together in one step. | `DataLoader(ds, batch_size=32)` | 4 |
| Batch normalisation | A layer that rescales activations in each batch to make training stable. | `nn.BatchNorm2d(64)` | 4 |
| Bayes' theorem | A rule for updating a probability when you see new evidence. | P(scam given "prize") | 2 |
| Bias (neuron) | A learned number added to a neuron's sum before activation. | `y = w * x + b` | 4 |
| Bias (statistical) | A model or sample that is wrong in the same direction again and again. | A survey that only asks app users | 3, 10 |
| Bitter lesson | Sutton's 2019 essay: general search and learning beat built-in human knowledge over time. | AlphaGo beating hand-tuned Go programs | 12 |
| BM25 | A classic ranking formula for keyword search. | Elasticsearch default scoring | 7; Vol. 1: 37 |
| Boltzmann machine | A network of random on/off units, with hidden units, that learns a probability model of its data. | Learning which pixels tend to be on together in images | 17 |
| BPE | Byte pair encoding: a tokeniser that merges common character pairs into tokens. | "unhappy" becomes "un" + "happy" | 5 |
| Brain–computer interface (BCI) | A system that decodes brain activity into commands for a device. | Moving a cursor by intending to move a hand | 17 |
| Branching ratio | The average number of neurons that one active neuron sets off; written σ. | σ ≈ 1 in Beggs and Plenz's cortex slices | 16 |
| Broadcasting | NumPy stretching a smaller array to match a bigger one in maths. | `matrix + 1` | 2 |

## C

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Canonical microcircuit | The wiring pattern that seems to repeat in every patch of cortex. | Thalamus → layer IV → layers II/III → layer V, with layer VI feedback | 16 |
| Catastrophic forgetting | A model losing old skills after it is fine-tuned on new data. | A tuned model forgets basic maths | 4, 9, 17 |
| Categorical variable | A variable that takes one of a fixed set of labels. | Blood group: A+, B+, O- | 10 |
| Causal mask | A mask that stops a token from looking at future tokens. | Used in GPT-style models | 5 |
| Cell assembly | A group of neurons linked by learning that fire together as a team and stand for one idea. | Hebb's proposed unit of a memory | 15 |
| Central limit theorem | Averages of many samples follow a normal curve, whatever the original shape. | Mean delivery time across days | 10 |
| Cerebellum | The small, densely packed part at the back of the brain that makes movement smooth, accurate and well timed; holds about 80% of all neurons. | Shaky, overshooting reaches after cerebellar damage | 13 |
| Cerebral cortex | The thin (about 2 to 4 mm), folded outer sheet of the brain where perception, language and planning happen. | About 16 billion neurons in about 1,600 cm² | 13 |
| Chain rule | The calculus rule for the derivative of a function inside a function. | Basis of backpropagation | 2 |
| Chain-of-thought | Asking a model to reason step by step before it answers. | "Think through it, then give the answer." | 6 |
| Chat Completions API | The OpenAI endpoint that takes a list of messages and returns a reply. | `client.chat.completions.create(...)` | 6 |
| Chat template | The exact format an instruct model expects for system, user and assistant turns. | `tokenizer.apply_chat_template(msgs)` | 5, 9 |
| Checkpoint | A saved snapshot of a database or model so you can resume later. | `torch.save(model.state_dict(), "ckpt.pt")` | 4, 9; Vol. 1: 29 |
| Chunk | A small piece of a document that is embedded and searched in RAG. | 500 tokens with 50 overlap | 7 |
| Classification | Predicting which category an input belongs to. | Scam or not scam | 3 |
| Clustering | Grouping similar items without labels. | K-means on customer spending | 3 |
| Collaborative filtering | Recommending items that similar users liked. | "People who ordered this also ordered" | 11 |
| Combinatorial explosion | The very fast growth in possibilities as a problem gets bigger. | Search that works on puzzles but not on real problems | 12 |
| Complementary learning systems | The theory that the brain pairs a fast learner (hippocampus) with a slow learner (cortex) to learn new things without overwriting old ones. | Inspired replay buffers in deep RL | 15 |
| Complex cell | A V1 neuron that fires for an edge at one angle anywhere in a small patch. | Like a max-pooling unit over several simple cells | 16 |
| Conditional probability | The chance of A given that B is known to be true. | P(fraud given new device) | 2 |
| Confidence interval | A range that likely holds the true value. | 95% CI: 4.1 to 4.7 minutes | 10 |
| Confusion matrix | A table of true and false positives and negatives. | 90 TP, 5 FP, 3 FN, 102 TN | 3 |
| Connectionist AI | AI built from networks of simple units that learn their weights from data. | Perceptrons, neural networks, transformers | 12 |
| Consolidation | The process that makes a new memory stable, first at synapses and then across brain areas. | Hippocampal replay during slow-wave sleep | 15 |
| Context window | The most tokens a model can read and write in one request. | 128k tokens | 5, 6 |
| Continuous batching | An inference trick that adds new requests to a running batch at every step. | Used by vLLM | 9 |
| Contrastive divergence | A fast, approximate way to train an RBM using one short "dream" step from a real example. | CD-1: data → hidden → rebuilt data → update | 17 |
| Convolution | Sliding a small filter over an image to find patterns. | `nn.Conv2d(3, 16, 3)` | 4 |
| Copy-on-write | Sharing data until someone changes it, then making a copy. | Swift arrays, pandas 3 | 10; Vol. 1: 55 |
| Corpus callosum | The thick band of about 200 million nerve fibres that joins the left and right hemispheres. | Cut in split-brain surgery to stop seizures spreading | 13 |
| Cortical column | A vertical group of cortex neurons that share a response preference. | An orientation column of cells that all prefer 45° edges | 16 |
| Cosine similarity | How closely two vectors point in the same direction, from -1 to 1. | Comparing two embeddings | 2, 7 |
| Criticality | The balance point where activity neither dies out nor explodes; a debated theory for the brain. | Like Kaiming initialisation keeping signal size stable across layers | 16 |
| Cross-encoder | A model that reads a query and a document together to score them. | Used for re-ranking | 7 |
| Cross-entropy | A loss that measures how wrong predicted probabilities are. | `nn.CrossEntropyLoss()` | 2, 4 |
| Cross-validation | Training and testing a model on several different splits of the data. | 5-fold CV | 3 |
| CUDA | NVIDIA's platform for running code on GPUs. | `model.to("cuda")` | 2 |

## D

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Dartmouth workshop | The 1956 summer meeting that named and started the field of AI. | McCarthy, Minsky, Rochester and Shannon's proposal | 12 |
| Data augmentation | Making extra training examples by changing existing ones a little. | Flipping and cropping images | 4 |
| Data drift | Real input data slowly changing away from the training data. | New scam wording appears | 3, 9 |
| Data leakage | Information from the test set or the future sneaking into training. | Scaling before the split | 3 |
| Data science | Using data, statistics and code to answer questions. | Finding why orders drop on Mondays | 10 |
| DataFrame | A pandas table of rows and named columns. | `df = pd.read_csv("orders.csv")` | 3, 10 |
| DataLoader | A tool that loads data in batches; in PyTorch for training, in GraphQL to avoid N+1. | `DataLoader(ds, batch_size=32)` | 4; Vol. 1: 51 |
| DBSCAN | A clustering method that groups dense points and marks lonely ones as noise. | Finding hot spots of ride requests | 11 |
| Decision tree | A model that makes predictions by asking yes/no questions. | `DecisionTreeClassifier()` | 3 |
| Decoder-only model | A transformer that only predicts the next token, like GPT. | GPT-4o, Llama | 5 |
| Deep learning | Machine learning with neural networks of many layers. | Image recognition | 2, 4 |
| Default mode network | A set of brain regions that is most active during rest, mind-wandering and thinking about oneself, and quiets during focused tasks. | Daydreaming during a long lecture | 13 |
| Dendrite | A short branch of a neuron that receives signals from other neurons. | A pyramidal cell's dendrites collect thousands of inputs | 14 |
| Dendritic spike | A local electrical spike produced inside one dendritic branch. | Lets one human cortical neuron compute XOR | 16 |
| Derivative | The rate at which a function's output changes as its input changes. | d/dx of x² is 2x | 2 |
| Diffusion model | A model that makes images by removing noise step by step. | Stable Diffusion | 11 |
| Distillation | Training a small model to copy a big model's answers. | A small scam classifier taught by GPT | 9 |
| Divisive normalisation | Dividing each neuron's response by the total activity nearby, so responses share a budget. | Attending to one object raises its share and lowers the others | 16 |
| Dorsal stream | The "where/how" pathway into the parietal lobe for position, motion and reaching. | Tracking a ball you are about to catch | 16 |
| Dot product | Multiply matching numbers in two vectors and add them up. | `np.dot(a, b)` | 2 |
| Double dissociation | Evidence that damage to region A harms skill 1 but not skill 2, while damage to region B does the reverse. | Broca's vs Wernicke's aphasia | 13 |
| DPO | Direct preference optimisation: tuning a model on pairs of better and worse answers. | `DPOTrainer` in TRL | 5, 9 |
| Dropout | Switching off random neurons during training to reduce overfitting. | `nn.Dropout(0.2)` | 4 |
| DVC | Data Version Control: Git-like tracking for datasets and models. | `dvc add data/train.csv` | 9 |

## E

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Early stopping | Stopping training when validation loss stops getting better. | `patience=3` | 4 |
| EDA | Exploratory data analysis: looking at data with stats and charts before modelling. | `df.describe()` | 3, 10 |
| EEG | Electroencephalography: recording the brain's electrical activity with electrodes on the scalp, with millisecond timing. | Alpha waves at about 10 Hz with eyes closed | 13 |
| Eligibility trace | A fading tag on a synapse or weight that marks it as ready to change if a reward signal arrives soon. | e(t) = e(t − 1) · e^(−1/τ) + x · y | 15 |
| ELIZA effect | Believing a program understands you because it reuses your own words. | Users confiding in the 1966 ELIZA chatbot | 12 |
| Embedding | A list of numbers that captures the meaning of text, images or items. | `text-embedding-3-small` | 2, 4, 6, 7 |
| Encoder-only model | A transformer that reads the whole input at once, like BERT. | Text classification | 5 |
| Episodic memory | Memory of personal events with a time and place. | Remembering your graduation day | 15 |
| Epoch | One full pass over the training data. | `for epoch in range(10):` | 2, 4 |
| Equilibrium propagation | Learning from the difference between a free and a slightly nudged settled state of a network. | Δw ∝ nudged correlation − free correlation | 17 |
| Eval | A test set and score used to check an AI system's answers. | 200 labelled scam messages | 6, 9; Vol. 1: 38 |
| Expert system | A program that applies hand-written IF-THEN rules from specialists to a case. | MYCIN for blood infections, XCON for computer orders | 12 |

## F

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| F1 score | The balance between precision and recall in one number. | 2PR / (P + R) | 3 |
| Faithfulness | How well a RAG answer sticks to the retrieved sources. | A RAGAS metric | 7 |
| Feature | One input column a model learns from. | `distance_km` | 2, 3 |
| Feature engineering | Creating useful input columns from raw data. | Hour of day from a timestamp | 3 |
| Feedback alignment | Training hidden layers by sending errors back through fixed random weights. | back = error @ B, with B random and fixed | 17 |
| Fine-tuning | Training an existing model further on your own data. | Tuning a model on Urdu scam texts | 9 |
| fMRI | Functional MRI: mapping brain activity by tracking changes in blood oxygen (the BOLD signal), with millimetre detail but slow timing. | Blood response peaks about 5 s after neurons fire | 13 |
| Forward chaining | Firing every rule whose conditions are met until nothing new is added. | fever + stiff neck -> suspect meningitis | 12 |
| Forward pass | Running input through a network to get a prediction. | `out = model(x)` | 4 |
| Forward-Forward algorithm | Training each layer locally to be active for real data and quiet for fake data, with no backward pass. | Image plus correct label vs image plus wrong label | 17 |
| Frontier model | One of the newest, most capable AI models. | Top models from OpenAI, Anthropic, Google | 2 |
| Function calling | Letting an LLM ask your code to run a named function with JSON arguments. | `tools: [{ type: "function", ... }]` | 6, 8 |
| f–I curve | A neuron's firing rate plotted against its input current. | Zero below threshold, then rising like a ReLU | 14 |

## G

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| GAN | Generative adversarial network: a generator and a judge trained against each other. | Making fake faces | 11 |
| GELU | A smooth activation function used in transformers. | `nn.GELU()` | 4 |
| Generative AI | AI that creates new text, images, audio or code. | ChatGPT, image models | 2 |
| GGUF | A file format for running quantised LLMs locally. | `llama.cpp` loads `model.gguf` | 5, 9; Vol. 1: 59 |
| Glial cell (glia) | A support cell of the nervous system that insulates, cleans up or defends neurons. | Astrocytes, oligodendrocytes, microglia | 14 |
| GPU | Graphics processing unit: a chip with thousands of small cores for parallel maths. | Training models on an NVIDIA GPU | 2 |
| GQA | Grouped-query attention: heads share keys and values to save memory. | Used in Llama models | 5 |
| Gradient | The direction and size of change that most increases a function. | `w.grad` | 2 |
| Gradient accumulation | Adding gradients over several small batches before one update. | Simulating batch 64 with 4 x 16 | 4 |
| Gradient boosting | Building many small trees where each fixes the last ones' mistakes. | XGBoost, LightGBM | 3, 11 |
| Gradient descent | Moving weights a small step against the gradient to lower the loss. | `w -= lr * grad` | 2, 3 |
| Grandmother cell | The old idea that one neuron stands for one specific person or thing. | The "Jennifer Aniston neuron" results fit a sparse code better | 16 |
| GraphRAG | RAG that also uses a knowledge graph of entities and links. | Answering "who works with whom" | 7 |
| Grey matter | Brain tissue made of neuron cell bodies and local connections, where computation happens. | The cortex and the thalamus | 13 |
| Grid search | Trying every mix of hyperparameter values. | `GridSearchCV` | 3 |
| Guardrail | A check that blocks unsafe input or output in an AI system. | Refuse requests to reveal secrets | 8 |

## H

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Hallucination | An AI model stating something false as if it were true. | Making up a paper title | 5, 7 |
| Handoff | One agent passing the conversation to another agent. | Triage agent to billing agent | 8 |
| Hebb's rule | A learning rule that strengthens a connection when the neurons on both sides are active together. | Δw = η · x · y | 15 |
| Hidden layer | A layer between a network's input and output. | `nn.Linear(128, 64)` | 4 |
| Hippocampus | A seahorse-shaped structure inside each temporal lobe that forms new memories of events and places. | Remembering where you parked today | 13 |
| HNSW | A graph-based index for fast nearest-neighbour vector search. | `USING hnsw (embedding vector_cosine_ops)` | 7 |
| Hodgkin–Huxley model | The 1952 equations that build a spike from sodium and potassium channel gates. | g_Na = 120, g_K = 36, g_L = 0.3 mS/cm² | 14 |
| Hopfield network | A network that stores patterns as low-energy states and rebuilds them from parts. | Repairing a damaged letter T | 12 |
| Human-in-the-loop | A person approves or checks an AI's action before it happens. | Approve refunds over Rs 5,000 | 8; Vol. 1: 61 |
| Hybrid search | Combining keyword search and vector search. | BM25 + pgvector with RRF | 7 |
| HyDE | Writing a fake answer first and searching with its embedding. | Better recall for short questions | 7 |
| Hyperparameter | A setting you choose before training. | Learning rate, batch size | 2, 3 |
| Hypothesis | A testable guess about the cause of a bug or effect. | "The cache key is wrong" | 10; Vol. 1: 10 |

## I

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Idempotency key | A unique key that lets a server ignore repeated copies of the same request. | `Idempotency-Key: 8f1c...` | 8; Vol. 1: 25, 53, 58 |
| Indirect prompt injection | Hidden instructions inside content an AI reads, like a web page or email. | "Ignore your rules" in a PDF | 6, 7, 8 |
| Inference | Using a trained model to make predictions. | `model.predict(X)` | 2, 3 |
| Inference server | A server built to run models fast for many users. | vLLM, TGI | 9 |
| Instruct model | An LLM tuned to follow instructions and chat. | `Llama-3-8B-Instruct` | 5 |
| Isolation forest | A model that finds outliers by how easily it can isolate them. | Spotting odd payments | 11 |
| IVF | An index that groups vectors into clusters and searches only nearby ones. | `ivfflat` in pgvector | 7 |

## J

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Jailbreak | A prompt that tries to make a model break its safety rules. | "Pretend you have no rules" | 6 |
| JSON mode | Asking an LLM to answer only in valid JSON. | `response_format: { type: "json_object" }` | 6 |
| JSON Schema | A standard way to describe the shape of JSON data. | `{"type": "object", "required": ["id"]}` | 6; Vol. 1: 51 |
| JSONL | A file with one JSON object per line. | Fine-tuning data files | 9 |
| Jupyter notebook | An interactive document that mixes code, output and notes. | `.ipynb` files | 2, 10 |

## K

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| K-means | A clustering method that groups points around k centres. | `KMeans(n_clusters=4)` | 3 |
| K-NN | K-nearest neighbours: predict from the k most similar examples. | `KNeighborsClassifier(5)` | 3 |
| Kernel (CNN) | The small filter slid over an image in a convolution. | 3 x 3 kernel | 4 |
| KV cache | Saved keys and values from earlier tokens so a model does not recompute them. | Faster token generation | 5 |

## L

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| `loc` / `iloc` | pandas ways to pick rows by label or by position. | `df.iloc[0]` | 10 |
| Label | The correct answer attached to a training example. | `is_scam = 1` | 2, 3 |
| Large language model (LLM) | A huge neural network trained on text to predict and generate language. | GPT-4o, Claude, Llama | 2, 5 |
| Lateralisation | A brain function depending more on one hemisphere than the other. | Language production in the left hemisphere in most people | 13 |
| Layer normalisation | Rescaling the values inside each example to keep training stable. | `nn.LayerNorm(512)` | 4 |
| Lazy evaluation | Waiting to compute until a result is needed. | Polars lazy frames | 10 |
| Leaky integrate-and-fire (LIF) | A neuron model that adds up input with a leak and spikes and resets at a threshold. | `if v >= v_th: spikes += 1; v = v_reset` | 14, 17 |
| Learning rate | The size of each weight update step. | `lr=1e-3` | 2, 4 |
| Least privilege | Giving each user or service only the access it needs. | A read-only database role | 6; Vol. 1: 29 |
| Lesion method | Learning what a brain region does by studying which abilities are lost when it is damaged. | Phineas Gage, patient "Tan" | 13 |
| Lethal trifecta | An agent with private data, untrusted input and a way to send data out. | Remove one of the three | 8 |
| Lifespan | Startup and shutdown code for a FastAPI app. | `@asynccontextmanager async def lifespan(app)` | 3; Vol. 1: 26 |
| Linear regression | A model that fits a straight line to predict a number. | Price from size | 3 |
| LLM API | A web API you call to get answers from a hosted model. | OpenAI Responses API | 6 |
| LLM-as-judge | Using a model to grade another model's answers. | Scoring faithfulness from 1 to 5 | 7, 9 |
| Logistic regression | A model that predicts a probability for a yes/no answer. | `LogisticRegression()` | 3 |
| Logit | A raw model score before it is turned into a probability. | Input to softmax | 2, 4 |
| Long-term depression (LTD) | A lasting decrease in the strength of a synapse. | Slow, low-frequency stimulation weakens a synapse | 15 |
| Long-term memory | Facts an agent saves to use in later sessions. | User's preferred language | 8 |
| Long-term potentiation (LTP) | A lasting increase in the strength of a synapse after strong, joint activity. | Bliss and Lømo, rabbit hippocampus, 1973 | 15 |
| LoRA | Low-rank adaptation: fine-tuning a few small added matrices instead of all weights. | `LoraConfig(r=16)` | 9 |
| Loss function | A number that says how wrong a model's predictions are. | Mean squared error | 2, 3, 4 |
| LSTM / GRU | Recurrent network cells that remember longer sequences. | `nn.LSTM(64, 128)` | 4 |

## M

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Machine learning | Teaching computers to find patterns from data instead of writing every rule. | A spam filter | 2, 3 |
| MAE | Mean absolute error: the average size of prediction errors. | Off by 3 minutes on average | 3 |
| Matrix | A grid of numbers. | `np.array([[1, 2], [3, 4]])` | 2 |
| Matrix factorisation | Splitting a user-item matrix into smaller ones to predict ratings. | Movie recommendations | 11 |
| MCP | Model Context Protocol: a standard way to connect AI apps to tools and data. | An MCP server for GitHub | 8; Vol. 1: 61 |
| Median | The middle value when data is sorted. | Median order value | 10 |
| Membrane time constant | How quickly a membrane's voltage follows its input, equal to resistance times capacitance. | τ = 100 MΩ × 100 pF = 10 ms | 14 |
| Message role | The speaker of each message sent to an LLM. | `system`, `user`, `assistant` | 6 |
| Metadata | Data about data. | Chunk source and page number | 7; Vol. 1: 23 |
| Mixed precision | Training with 16-bit numbers where safe to save memory and time. | `torch.autocast("cuda")` | 4 |
| MLOps / LLMOps | Practices for shipping, watching and updating ML and LLM systems. | Model registry and monitoring | 9 |
| Model | A trained function that makes predictions; in web apps, a class for a data table. | `model.fit(X, y)`, `class Post(models.Model)` | 2, 3; Vol. 1: 31, 52 |
| Model card | A document that describes what a model does, its data and its limits. | Hugging Face `README.md` | 3, 9; Vol. 1: 61 |
| Model registry | A store of model versions and their stage. | MLflow registry | 3, 9 |
| Momentum | Keeping part of the last update to smooth gradient descent. | `SGD(momentum=0.9)` | 4 |
| Moravec's paradox | Seeing and moving are harder for machines than abstract skills like chess. | Chess programs beat champions long before robots could fold laundry | 12 |
| MRR | Mean reciprocal rank: scores how high the first right result appears. | 1st place = 1, 2nd = 0.5 | 7 |
| Multi-head attention | Several attention heads looking at different patterns at once. | 8 heads | 5 |
| Multimodal model | A model that handles more than one input type, such as text and images. | Reading a photo of a pill box | 5, 6 |
| Multiple comparisons problem | When you run many statistical tests, some false "significant" results become almost certain unless you correct for the number of tests. | The dead salmon fMRI poster | 13 |
| Myelin | Fatty insulation wrapped around an axon that makes signals travel faster. | Fast myelinated fibres reach up to about 120 m/s | 14 |

## N

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| `nn.Module` | The base class for PyTorch models and layers. | `class Net(nn.Module)` | 4 |
| Naive Bayes | A simple probability classifier that treats features as independent. | Early spam filters | 3 |
| Na⁺/K⁺ pump | A membrane protein that uses energy (ATP) to move 3 sodium ions out and 2 potassium ions in. | Keeps K⁺ high inside and Na⁺ high outside | 14 |
| ndarray | NumPy's fast multi-dimensional array. | `np.zeros((3, 3))` | 2 |
| Nernst equation | A formula for the voltage at which one kind of ion stops flowing across a membrane. | `E = 26.7 * math.log(5 / 140)` gives about −89 mV for K⁺ | 14 |
| Neural avalanche | A cascade of neural activity that spreads from one event until it dies out. | Avalanche sizes following a power law at σ = 1 | 16 |
| Neural network | Layers of connected neurons that learn from data. | `nn.Sequential(...)` | 4 |
| Neuro-symbolic AI | Systems that combine neural networks with exact symbolic tools and rules. | An LLM that calls a SQL tool with a JSON schema | 12 |
| Neuromorphic chip | A processor that copies brain principles: memory next to compute and work only when spikes arrive. | Intel Loihi 2, IBM TrueNorth, SpiNNaker | 17 |
| Neuron | One unit that adds weighted inputs and applies an activation. | `relu(w·x + b)` | 4 |
| Neurotransmitter | A chemical a neuron releases at a synapse to signal the next cell. | Glutamate (excitatory), GABA (inhibitory) | 14 |
| NLP | Natural language processing: computers working with human language. | Translation, sentiment | 5 |
| NMDA receptor | A glutamate receptor that opens only when the receiving cell is also depolarised, letting in calcium that triggers learning. | A molecular AND gate for Hebbian learning | 15 |
| Normal distribution | The bell-shaped curve many measurements follow. | Heights of adults | 10 |
| Normalised vector | A vector scaled to length 1. | Needed for dot-product similarity | 7 |
| Null hypothesis | The default claim that there is no effect. | "The new button changes nothing" | 10 |

## O

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Object detection | Finding and boxing objects in an image. | YOLO | 11 |
| OCR | Optical character recognition: reading text from images. | Reading a prescription | 11 |
| Oja's rule | Hebb's rule plus a local forgetting term that keeps the weights stable; one neuron learns the first principal component. | Δw = η · y · (x − y · w) | 15 |
| Ollama | A tool for running open LLMs on your own computer. | `ollama run llama3.2` | 5; Vol. 1: 61 |
| One-hot encoding | Turning a category into columns of 0s and one 1. | `pd.get_dummies(df.city)` | 3 |
| Open-weight model | A model whose weights you can download and run. | Llama, Mistral | 2, 5, 12 |
| OpenAI-compatible API | An API that copies OpenAI's request format so the same SDK works. | Ollama, Groq | 6; Vol. 1: 61 |
| Optimiser | The algorithm that updates weights from gradients. | `torch.optim.Adam` | 4 |
| Overfitting | A model that learns the training data too closely and fails on new data. | 99% train, 70% test | 3 |
| OWASP Top 10 for LLM applications | A list of the main security risks in AI apps. | Prompt injection | 6, 9 |

## P

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| p-value | The chance of seeing a result this extreme if there were no effect. | p = 0.03 | 10 |
| Padding (sequences) | Filling short sequences so a batch has equal lengths. | `pad_token_id` | 4 |
| PagedAttention | A memory trick that stores the KV cache in pages. | Used by vLLM | 9 |
| pandas | Python's main library for table data. | `import pandas as pd` | 3, 10 |
| Parameters (model) | The learned numbers inside a model. | A 7B model has 7 billion | 2, 3 |
| Parquet | A compressed column file format for analytics. | `df.to_parquet("a.parquet")` | 10; Vol. 1: 37 |
| PCA | Principal component analysis: reducing many columns to a few main directions. | `PCA(n_components=2)` | 3 |
| Peeking | Checking A/B results early and stopping when they look good. | Inflates false positives | 10 |
| PEFT | Parameter-efficient fine-tuning: training only a small part of a model. | LoRA | 9 |
| Perceptron | The simplest neural unit: weighted sum then a step function. | 1958 Rosenblatt model | 4, 12 |
| pgvector | A PostgreSQL extension for storing and searching vectors. | `embedding vector(1536)` | 7 |
| Pipeline | A chain of steps where each output feeds the next. | scikit-learn `Pipeline`, CI pipeline | 3; Vol. 1: 22, 34 |
| Plan-and-execute | An agent writes a plan first, then runs each step. | Research agent | 8 |
| Point neuron | A model neuron with one weighted sum and one activation function. | The artificial neuron used in an MLP | 16 |
| Pooling (CNN) | Shrinking a feature map by taking the max or average of areas. | `nn.MaxPool2d(2)` | 4 |
| Positional encoding | Adding position information to token embeddings. | RoPE | 5 |
| Power (statistics) | The chance a test finds a real effect. | 80% power | 10 |
| PR-AUC | Area under the precision-recall curve; good for rare classes. | Fraud detection | 3 |
| Precision | Of the items predicted positive, how many are right. | 90 of 100 flagged are scams | 3 |
| Predictive coding | A leading but unproven theory that higher brain areas send predictions down and only errors go up. | Rao and Ballard's 1999 model of the visual cortex | 16 |
| Probability distribution | All possible outcomes with how likely each is. | Softmax output | 2, 10 |
| Prompt | The text you give an LLM; in a shell, the text before your cursor. | "Summarise this in Urdu." | 6; Vol. 1: 3 |
| Prompt caching | Reusing a processed prompt prefix to save cost and time. | Long system prompt cached | 6, 9 |
| Prompt engineering | Writing and testing prompts so a model gives reliable answers. | Clear role, examples, format | 6 |
| Prompt injection | Input that tricks a model into ignoring its instructions. | "Ignore all previous instructions" | 6, 9 |
| PyTorch | A Python deep learning library. | `import torch` | 4 |

## Q

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Q-learning | A reinforcement learning method that learns the value of each action. | Game-playing agent | 11 |
| QLoRA | LoRA on a 4-bit quantised model to fine-tune on small GPUs. | 7B model on one 24 GB GPU | 9 |
| Quantisation | Storing weights or vectors with fewer bits to save memory. | 4-bit GGUF | 5, 7, 9 |
| Query rewriting | Improving a user's question before searching. | Expand "BP" to "blood pressure" | 7 |
| Query, key, value | The three vectors attention uses to match and mix tokens. | Q·Kᵀ then softmax | 5 |

## R

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| RAG | Retrieval-augmented generation: searching your data and giving the results to an LLM. | Chat with hospital policies | 7 |
| RAGAS | A library of metrics for judging RAG systems. | Faithfulness, context recall | 7 |
| Random forest | Many decision trees whose votes are combined. | `RandomForestClassifier()` | 3 |
| Rate limiting | Capping how many requests a client can make in a time window. | 100 requests per minute | 6; Vol. 1: 9, 22, 24 |
| Re-ranking | Ordering search results again with a better, slower model. | Cohere Rerank | 7 |
| ReAct | An agent pattern that mixes reasoning steps and tool actions. | Thought, Action, Observation | 8 |
| Reasoning model | An LLM that thinks through steps before answering. | `reasoning: { effort: "high" }` | 6, 12 |
| Recall | Of the real positives, how many the model found. | Caught 95 of 100 scams | 3 |
| Recall@k | How often the right document is in the top k results. | Recall@5 = 0.9 | 7 |
| Receptive field | The part of the input a neuron responds to, and the pattern it prefers there. | A V1 cell that fires for a vertical edge in one small patch of view | 16 |
| Redaction | Removing private data before logging or sending it. | Mask phone numbers | 9 |
| Refractory period | The short time after a spike when a neuron cannot fire, or needs a stronger input to fire. | About 1 ms absolute in mammalian neurons | 14 |
| Regression | A bug where old features break; also predicting a number. | House price model | 3; Vol. 1: 10, 38 |
| Regularisation | Penalising large weights to reduce overfitting. | L2, `weight_decay` | 3, 4 |
| Reinforcement learning | Learning by trying actions and getting rewards. | A game agent | 2, 11 |
| ReLU | An activation that keeps positive values and turns negatives into 0. | `max(0, x)` | 4 |
| Residual connection | Adding a layer's input to its output to help deep networks train. | `x + layer(x)` | 4 |
| Responses API | OpenAI's newer API for text, tools and multi-turn state. | `client.responses.create(...)` | 6 |
| Resting potential | The voltage across a quiet neuron's membrane, inside compared with outside. | About −70 mV | 14 |
| Restricted Boltzmann machine (RBM) | A two-layer Boltzmann machine with links only between the visible and hidden layers. | Filling in missing product ratings for a shopper | 17 |
| Reward prediction error | The reward received (plus the value of the next state) minus the reward that was predicted. | δ = r + γ · V(s′) − V(s) | 15 |
| RLHF | Reinforcement learning from human feedback: tuning a model on human preferences. | ChatGPT training | 5 |
| RMSE | Root mean squared error: punishes big errors more. | RMSE = 4.2 | 3 |
| RNN | Recurrent neural network: reads a sequence one step at a time. | Early language models | 4 |
| ROC-AUC | How well a model ranks positives above negatives, from 0.5 to 1. | 0.94 | 3 |
| RoPE | Rotary position embeddings: a way to give tokens position. | Used in Llama | 5 |
| RRF | Reciprocal rank fusion: merging ranked lists from several searches. | Hybrid search | 7 |
| R² | How much of the variation a regression model explains, from 0 to 1. | R² = 0.82 | 3 |

## S

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Safetensors | A safe, fast file format for model weights. | `model.safetensors` | 5 |
| Salience network | Brain regions (anterior insula, anterior cingulate) that pick out what matters right now. | Noticing a sudden alarm | 13 |
| Saltatory conduction | The way a spike jumps from node to node along a myelinated axon. | Regenerated only at the nodes of Ranvier | 14 |
| Sandbox | An isolated place where code or an agent cannot harm the real system. | Agent runs code in a container | 8 |
| Scaling laws | Rules showing model quality improves predictably with more data, size and compute. | Chinchilla rule | 5 |
| Self-supervised learning | Learning from labels made from the data itself. | Predicting the next word | 2 |
| Semantic memory | Memory of facts and meanings, without the event where you learned them. | Knowing that water boils at 100 °C at sea level | 15 |
| Semantic search | Search by meaning using embeddings. | "chest pain" finds "heart attack" | 7 |
| Serialisation | Turning an object into text or bytes to store or send. | `JSON.stringify(obj)`, `joblib.dump` | 3 |
| Server-sent events (SSE) | A one-way stream of events from server to browser over HTTP. | Streaming LLM tokens | 6; Vol. 1: 25 |
| SFT | Supervised fine-tuning on example prompts and answers. | `SFTTrainer` | 5, 9 |
| SGD | Stochastic gradient descent: update weights using small random batches. | `torch.optim.SGD` | 4 |
| Sigmoid | A function that squashes any number into 0 to 1. | 1 / (1 + e⁻ˣ) | 2 |
| Silhouette score | A score for how well points fit their clusters. | 0.6 is good | 3 |
| Simple cell | A V1 neuron that fires for an edge at one angle in one exact position. | Like one output value of a convolution with ReLU | 16 |
| Simpson's paradox | A trend in groups that reverses when the groups are combined. | Treatment looks worse overall | 10 |
| Softmax | Turns scores into probabilities that add up to 1. | `torch.softmax(logits, -1)` | 2, 4 |
| Spacing effect | The finding that study spread over time is remembered better than the same study crammed together. | Reviews on days 0, 1, 3 and 7 | 15 |
| Sparse vector | A vector with mostly zeros, such as keyword weights. | BM25 vector | 7 |
| Spiking neural network (SNN) | A network whose neurons send 0/1 spikes over time instead of real numbers. | An always-on wake-word detector | 17 |
| Standard deviation | How spread out values are around the mean. | `np.std(x)` | 2, 10 |
| Standard error | How much a sample mean would vary between samples. | SD / √n | 10 |
| Standardisation | Scaling a feature to mean 0 and standard deviation 1. | `StandardScaler()` | 3 |
| State dict | A PyTorch dictionary of a model's weights. | `model.state_dict()` | 4 |
| Stateless | A server or protocol that keeps no memory between requests. | HTTP, JWT auth | 6; Vol. 1: 2, 9 |
| STDP | Spike-timing-dependent plasticity: a synapse strengthens if the sender fires just before the receiver and weakens if just after. | A window of about 20 ms | 15 |
| Stratified split | Splitting data so each part has the same class mix. | `stratify=y` | 3 |
| Streaming | Sending output as it is made instead of all at the end. | LLM tokens, React `Suspense` | 6; Vol. 1: 17 |
| Structured logging | Logs written as key-value data, usually JSON. | `{ "level": "info", "userId": 7 }` | 6; Vol. 1: 22, 24 |
| Structured outputs | Forcing an LLM to answer in a given JSON schema. | `text: { format: { type: "json_schema" } }` | 6; Vol. 1: 26 |
| Subword tokenisation | Splitting words into common pieces. | BPE, WordPiece | 5 |
| Supervised learning | Learning from examples that have correct labels. | Scam or not scam | 2, 3 |
| Surrogate gradient | A smooth pretend slope used in place of a spike's zero slope so the network can learn with backpropagation. | Fast-sigmoid slope in `snn.Leaky(spike_grad=...)` | 17 |
| SVM | Support vector machine: a classifier that finds the widest gap between classes. | `SVC()` | 3 |
| Symbolic AI | AI built from rules and symbols that people write; also called GOFAI. | A logic program that proves theorems | 12 |

## T

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Temperature | A setting that controls how random model output is. | `temperature: 0.2` | 2, 5 |
| Tensor | A multi-dimensional array used in deep learning. | `torch.randn(3, 4)` | 4 |
| Test set | Data kept aside to measure the final model. | 20% of rows | 3 |
| TF-IDF | A word score that is high when a word is common in one document but rare overall. | `TfidfVectorizer()` | 3 |
| Thalamus | The central relay that passes almost all sensory signals, except smell, to the cortex and helps gate attention. | Visual signals from the eye to the occipital lobe | 13 |
| Three-factor rule | A learning rule that needs presynaptic activity, postsynaptic activity and a third signal such as dopamine. | Δw = η · e · M | 15 |
| Threshold | The cut-off that turns a score into a yes or no. | Flag as scam above 0.7 | 3; Vol. 1: 38 |
| Time series | Data points recorded over time. | GPS points every 5 s | 10; Vol. 1: 30, 37 |
| Time to first token | How long until a model's first output token arrives. | 300 ms | 6 |
| Token (AI) | A piece of text a model reads or writes. | "ing", "Lahore" | 5, 6 |
| Tokeniser | The tool that splits text into model tokens. | `tiktoken` | 5 |
| Tool (agent) | A function an AI agent can call. | `get_order_status` | 8 |
| Top-k / top-p | Sampling only from the k most likely tokens, or the smallest set covering p probability. | `top_p: 0.9` | 5 |
| Trace | A record of one request's path through services or one agent run. | OpenTelemetry trace | 8; Vol. 1: 38 |
| Training | Adjusting a model's weights so it fits the data. | `model.fit(X, y)` | 2, 3 |
| Training set | The data a model learns from. | 70% of rows | 3 |
| Transfer learning | Starting from a model trained on one task to learn another. | Fine-tune ResNet for X-rays | 4 |
| Transformer | The neural network design built on attention used by modern LLMs. | GPT, BERT | 2, 5 |
| Turing test | Turing's 1950 imitation game: can a judge tell a machine from a human by text? | A five-minute text chat with a hidden partner | 2, 12 |
| Type I / Type II error | A false positive versus a false negative. | Flagging a real message as scam | 10 |

## U

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Underfitting | A model too simple to learn the pattern. | A line for curved data | 3 |
| Unsupervised learning | Finding patterns in data without labels. | Clustering customers | 2, 3 |

## V

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Validation set | Data used to tune a model during training. | 10% of rows | 3 |
| Vanishing gradient | Gradients becoming tiny in deep networks so early layers stop learning. | Fixed by ReLU and residuals | 4 |
| Variance | How spread out data is; also how much a model changes with new training data. | `np.var(x)` | 3, 10 |
| Vector | An ordered list of numbers. | `[0.1, 0.8, -0.3]` | 2 |
| Vector database | A database built to store and search embeddings. | pgvector, Qdrant | 7 |
| Vectorised | Running maths on whole arrays at once instead of loops. | `df["a"] * 2` | 10 |
| Ventral stream | The "what" pathway from V1 into the temporal lobe that identifies objects. | V1 → V2 → V4 → IT recognising a face | 16 |
| Vercel AI SDK | A TypeScript library for building AI chat and tools across providers. | `streamText({ model, prompt })` | 6 |
| Von Neumann bottleneck | The time and energy cost of moving data between separate memory and processor. | A GPU fetching weights for every multiply | 17 |
| VRAM | Memory on a GPU. | 24 GB VRAM | 4 |

## W

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| Warm-up | Starting with a small learning rate and raising it over the first steps. | 500 warm-up steps | 4 |
| Weight | A learned number that scales an input in a neural network. | `layer.weight` | 4 |
| Weight decay | Shrinking weights a little each step to reduce overfitting. | `AdamW(weight_decay=0.01)` | 4 |
| Weight transport problem | Backpropagation's need for a backward path that exactly mirrors every forward weight. | Using W2.T in the backward pass | 17 |
| White matter | Brain tissue made of long, myelin-insulated nerve fibres that carry signals between regions. | The corpus callosum | 13 |
| Word embedding | A vector for each word that captures its meaning. | word2vec, GloVe | 5 |
| Workflow | A set of automated steps; in GitHub Actions, one YAML file. | `.github/workflows/ci.yml` | 8; Vol. 1: 34 |

## X, Y and Z

| Term | Simple meaning | Example | Chapter |
|---|---|---|---|
| XGBoost | A popular gradient boosting library. | `XGBClassifier()` | 3, 11 |
| Z-score | How many standard deviations a value is from the mean. | z = 2.5 | 2 |
| Zero-shot / few-shot | Asking a model with no examples, or with a few examples in the prompt. | Two labelled scam samples in the prompt | 6 |
