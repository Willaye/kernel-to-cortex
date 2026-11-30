# Chapter 38: Deep Learning and Neural Networks

In Chapter 37 (Machine Learning Fundamentals) you built a scam SMS classifier with TF-IDF and logistic regression. It works well, but you had to decide the features yourself: which words to count, how to weight them, whether to look at pairs of words. For images, sound and long text, hand-made features stop working. Nobody can write rules that turn the pixels of a WhatsApp screenshot into "this is a fake bank message". Deep learning solves this by letting the model learn its own features from raw data.

Every large language model you will call in later chapters, every face filter, every speech-to-text system and every modern recommendation engine is a neural network. As an AI engineer you may never train a GPT-sized model, but you will fine-tune models, debug training runs, read model cards, choose between GPUs, explain why a model overfits and decide whether a small custom network is cheaper than an API call. You can only do this if you understand what happens inside a network, from a single neuron to a full training loop on a GPU.

This chapter starts with one artificial neuron written in five lines of NumPy. We then build up layers, losses and backpropagation by hand, so that nothing is magic. After that we switch to PyTorch and build real models: a multilayer perceptron, a convolutional network for images, a recurrent network for sequences, and a transfer-learning model. We finish by training a small scam-message network for ScamShield AI and serving it with FastAPI.

**What you will learn in this chapter**

- What a neuron and a perceptron are, and why one neuron cannot solve every problem
- Activation functions: sigmoid, tanh, ReLU, GELU and softmax, and when to use each
- Multilayer networks, the forward pass and how to reason about tensor shapes
- Loss functions for regression, binary and multi-class classification
- Backpropagation step by step, first by hand and then in NumPy
- Optimisers (SGD, momentum, Adam, AdamW), learning rates and schedules
- Batches, epochs, initialisation, batch norm, layer norm and dropout
- PyTorch from zero: tensors, autograd, `nn.Module`, `Dataset`, `DataLoader`, the training loop, evaluation, saving and loading, GPUs
- Convolutional networks for images and recurrent networks (RNN, LSTM) for sequences
- Why transformers replaced RNNs, and what embeddings are
- Transfer learning, GPUs and TPUs, mixed precision
- PyTorch vs TensorFlow/Keras vs JAX
- Practical training tips and a debugging checklist

> **Analogy:** Picture a huge mixing desk in a recording studio with millions of knobs. Music goes in one side and sound comes out the other. At first the knobs are set randomly and the sound is noise. A teacher listens, says how far the sound is from the target song, and tells you, for every knob, which direction to turn it and by how much. You turn every knob a tiny amount and play again. After thousands of rounds, the desk produces the song. The knobs are the network's **weights**, the "how far" is the **loss**, the "which direction" is the **gradient**, and the repeated small turns are **training**. We will come back to this desk throughout the chapter.

## 38.1 From machine learning to deep learning

### What "deep" means

A **neural network** is a function built from many simple units called **neurons**, arranged in **layers**. Each layer takes numbers in, transforms them and passes new numbers to the next layer. A network with many layers is called **deep**, and training such networks is **deep learning**.

```text
 raw input         layer 1          layer 2          layer 3       output
 (pixels,      (simple features) (combinations)  (whole concepts)
  words)
   x  ────────►   edges,   ────────►  shapes,  ────────►  "cat",  ────► 0.97
                  letters             words              "scam"
```

Each layer builds on the one before it. In an image network, early layers learn edges and colours, middle layers learn textures and parts (an eye, a wheel), and late layers learn whole objects. Nobody programs these features. They appear because they help reduce the loss.

> **Difference:** **classical machine learning vs deep learning.** In classical ML (Chapter 37) a human designs the features (word counts, ratios, dates) and a fairly simple model such as logistic regression or a random forest learns from them. In deep learning the model learns the features itself from raw data (pixels, characters, audio samples). Classical ML wins on small tabular data sets, trains in seconds on a laptop and is easy to explain. Deep learning wins on images, audio, text and very large data sets, but needs more data, more compute and more care.

> **The problem it solved:** In 1943 Warren McCulloch and Walter Pitts described a mathematical model of a neuron. In 1958 Frank Rosenblatt built the **perceptron**, a machine that learned to recognise simple patterns, and the press predicted thinking machines. In 1969 Marvin Minsky and Seymour Papert's book *Perceptrons* showed that a single-layer perceptron cannot learn even the simple XOR function, and funding for neural networks dried up. Multilayer networks could solve XOR, but nobody had a practical way to train them until **backpropagation** was popularised in 1986 by David Rumelhart, Geoffrey Hinton and Ronald Williams. Yann LeCun used it to train convolutional networks that read handwritten cheque digits in the late 1980s and 1990s. Networks were still slow and data was small, so other methods dominated. In 2012 **AlexNet** (Alex Krizhevsky, Ilya Sutskever and Hinton) trained a deep convolutional network on two GPUs and won the ImageNet image recognition competition by a very large margin. Three things had come together: big labelled data sets, cheap GPU computing and a few training tricks such as ReLU and dropout. That moment started the deep learning era that led to transformers (2017) and today's LLMs (Chapter 39).

### When to use deep learning, and when not to

| Situation | Better choice | Why |
|---|---|---|
| 5,000 rows of tabular data (donors, orders) | Gradient boosting (Chapter 37) | Trains fast, often more accurate on tables, easy to explain |
| Images, screenshots, scans | Deep learning (CNN or vision transformer) | Raw pixels need learned features |
| Audio, speech | Deep learning | Same reason |
| Free text in Urdu and English | Pre-trained transformer or LLM API | Language needs huge pre-training you cannot repeat |
| Very little labelled data | Transfer learning from a pre-trained model | Re-uses features learned elsewhere |
| You need an answer next week with no GPU | An API (Chapter 40) | Training is not always the right job |

> **Key idea:** Deep learning is not "better machine learning". It is the right tool when the data is raw and high-dimensional (pixels, audio, text) and you have enough data or a pre-trained model to start from.

> **In one line:** Deep learning trains many stacked layers of simple units so that the model learns its own features from raw data.

## 38.2 The neuron and the perceptron

### One artificial neuron

An artificial neuron does three things:

1. It multiplies each input by a **weight** (how important that input is).
2. It adds the results together, plus a **bias** (a constant that shifts the result).
3. It passes the sum through an **activation function** that decides the output.

```text
   inputs      weights
   x1 = 0.9 ──── w1 = 2.0 ──┐
                             │
   x2 = 0.2 ──── w2 = -1.0 ──┼──►  z = w·x + b  ──►  activation  ──►  output
                             │       = 2.1           sigmoid(2.1)       0.891
   x3 = 1.0 ──── w3 = 1.5 ──┘
                    bias b = -1.0
```

In maths, the weighted sum is a **dot product** (Chapter 36, The AI Landscape and the Maths You Need):

```text
z = w1*x1 + w2*x2 + w3*x3 + b  =  w · x + b
```

The same neuron in NumPy:

```python
import numpy as np

x = np.array([0.9, 0.2, 1.0])    # inputs, e.g. three features of a message
w = np.array([2.0, -1.0, 1.5])   # weights: learned importance of each input
b = -1.0                         # bias: learned offset

z = np.dot(w, x) + b             # weighted sum: 1.8 - 0.2 + 1.5 - 1.0 = 2.1
output = 1 / (1 + np.exp(-z))    # sigmoid activation squashes z into (0, 1)

print(z, output)                 # 2.1 0.8909...
```

If the three inputs were "contains a link", "message length" and "mentions a prize", a neuron with these weights would say "0.89 likely scam". The neuron is exactly logistic regression from Chapter 37. A neural network is many of these joined together.

> **Analogy:** A neuron is a small committee voter. Each input is an argument, each weight is how much the voter trusts that argument, the bias is the voter's personal mood before hearing anything, and the activation is the final decision rule ("vote yes if I am convinced enough").

> **Difference:** **weight vs bias.** A weight multiplies one specific input, so it controls how strongly that input matters. The bias is added regardless of the inputs, so it shifts the threshold at which the neuron "fires". Without a bias, a neuron's line of decision would always have to pass through the origin, which limits what it can learn.

### The perceptron and its learning rule

Rosenblatt's **perceptron** is one neuron with a **step function** as activation: output 1 if `z > 0`, otherwise 0. It learns with a simple rule: when it is wrong, nudge the weights towards the right answer.

```text
w = w + learning_rate * (target - prediction) * x
b = b + learning_rate * (target - prediction)
```

When the prediction is correct, `target - prediction` is 0 and nothing changes. Here is a perceptron learning the AND gate:

```python
import numpy as np

# AND gate: output 1 only when both inputs are 1
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]])
y = np.array([0, 0, 0, 1])

w = np.zeros(2)   # one weight per input
b = 0.0           # bias
lr = 0.1          # learning rate: how big each correction is

for epoch in range(10):
    errors = 0
    for xi, target in zip(X, y):
        pred = 1 if np.dot(w, xi) + b > 0 else 0   # step function
        update = lr * (target - pred)             # 0 when correct
        w += update * xi
        b += update
        errors += int(update != 0)
    print(f"epoch {epoch}: errors={errors} w={w} b={b:.1f}")
    if errors == 0:
        break
```

Output (it reaches zero errors at epoch 5):

```text
epoch 0: errors=1 w=[0.1 0.1] b=0.1
epoch 1: errors=3 w=[0.2 0.1] b=0.0
epoch 2: errors=3 w=[0.2 0.1] b=-0.1
epoch 3: errors=2 w=[0.2 0.2] b=-0.1
epoch 4: errors=1 w=[0.2 0.1] b=-0.2
epoch 5: errors=0 w=[0.2 0.1] b=-0.2
```

### Why one neuron is not enough: XOR

A single neuron draws one straight line (in 2D) or one flat plane (in more dimensions) through the input space. Everything on one side is class 1, everything on the other side is class 0. This is called a **linear decision boundary**.

AND is **linearly separable**: one line separates the single `1` from the three `0`s. XOR (exclusive or: 1 when exactly one input is 1) is not.

```text
     AND                         XOR
 x2                          x2
  1 │  0        1             1 │  1        0
    │      ╲                    │
    │        ╲  one line        │     no single straight
    │          ╲ works          │     line separates the
  0 │  0        0╲            0 │  0        1   1s from the 0s
    └──────────────── x1        └──────────────── x1
       0        1                  0        1
```

If you change `y` in the perceptron code to `[0, 1, 1, 0]`, it never reaches zero errors. The fix is to add a **hidden layer**: neurons between the input and the output. One hidden neuron can learn "x1 OR x2", another "x1 AND x2", and the output neuron combines them into "OR but not AND", which is XOR. Stacking layers lets the network bend its decision boundary.

> **Key idea:** A single neuron can only draw a straight boundary. Hidden layers with non-linear activations let a network draw any shape of boundary, which is why depth matters.

> **In one line:** A neuron is a weighted sum plus a bias passed through an activation function; a perceptron is one such neuron with a step activation and a simple correction rule.

## 38.3 Activation functions

### Why we need non-linearity

Suppose you stack two layers with no activation function. Layer 1 computes `W1·x`, layer 2 computes `W2·(W1·x)`. Matrix multiplication is associative, so this equals `(W2·W1)·x`, which is one single linear layer. A hundred linear layers collapse into one. The **activation function** adds a bend (a non-linearity) after each layer so that stacking actually adds power.

> **Common mistake:** Forgetting the activation between layers, for example writing `nn.Sequential(nn.Linear(10, 64), nn.Linear(64, 1))`. The model trains without errors but behaves exactly like logistic regression, no matter how many layers you add. Always put an activation such as `nn.ReLU()` between linear layers.

### The common activation functions

```text
 sigmoid                tanh                   ReLU
  1 ┤        ____        1 ┤       ____          │        /
    │      /             0 ┤──────/───           │       /
0.5 ┤─────/              -1┤ ____/               │      /
  0 ┤____/                 │                 0 ──┼─────/
    └─────┼─────           └─────┼─────          └─────┼─────
          0                      0                     0
```

| Function | Formula (simple form) | Output range | Where it is used |
|---|---|---|---|
| **Sigmoid** | `1 / (1 + e^-z)` | 0 to 1 | Output of binary classifiers (a probability); gates inside LSTMs |
| **Tanh** | `(e^z - e^-z) / (e^z + e^-z)` | -1 to 1 | Hidden layers of older networks and RNNs |
| **ReLU** | `max(0, z)` | 0 to infinity | Default for hidden layers in MLPs and CNNs |
| **Leaky ReLU** | `z if z > 0 else 0.01*z` | any | When many ReLU units "die" |
| **GELU** | `z * Φ(z)` (Φ = normal CDF) | about -0.17 to infinity | Transformers (BERT, GPT) |
| **Softmax** | `e^zi / Σ e^zj` | 0 to 1, sums to 1 | Output of multi-class classifiers |

Values from the NumPy check for inputs `[-3, -1, 0, 1, 3]`:

```text
sigmoid: [0.047 0.269 0.5   0.731 0.953]
tanh:    [-0.995 -0.762 0.    0.762 0.995]
ReLU:    [0. 0. 0. 1. 3.]
```

### Sigmoid and tanh: the vanishing gradient problem

Sigmoid and tanh are smooth and bounded, which looked ideal. Their weakness is that they **saturate**: for large positive or negative inputs the curve is almost flat, so its slope (derivative) is close to 0. The largest slope of sigmoid is only 0.25, at `z = 0`.

During backpropagation (section 38.6) gradients are multiplied by these slopes once per layer. Multiply ten numbers smaller than 0.25 together and the result is tiny. Early layers receive almost no learning signal and stop improving. This is the **vanishing gradient problem**, and it is one main reason deep networks were hard to train before about 2010.

### ReLU: simple and fast

**ReLU** (Rectified Linear Unit) returns the input if it is positive and 0 otherwise. Its slope is exactly 1 for positive inputs, so gradients pass through many layers without shrinking. It is also very cheap to compute. ReLU was one of the tricks that made AlexNet train well.

ReLU's weakness is the **dying ReLU** problem: if a neuron's input becomes negative for every example (often after a too-large learning rate step), its output and gradient are always 0, and it never recovers. **Leaky ReLU** keeps a small slope for negative inputs to avoid this.

### GELU: the transformer default

**GELU** (Gaussian Error Linear Unit) looks like a smooth ReLU: close to 0 for negative inputs, close to `z` for large positive ones, with a soft curve near 0. Its smoothness tends to help very deep networks, and it is the standard choice in BERT, GPT-style models and vision transformers. **SiLU** (also called Swish, `z * sigmoid(z)`) is a similar smooth function used in many modern LLMs.

### Softmax: turning scores into probabilities

The last layer of a multi-class classifier outputs one raw score per class. These raw scores are called **logits**. **Softmax** turns logits into probabilities that are all positive and sum to 1:

```python
import numpy as np

def softmax(logits):
    # Subtract the max first: same result, but avoids overflow in exp()
    e = np.exp(logits - logits.max())
    return e / e.sum()

logits = np.array([2.0, 1.0, 0.1])     # scores for: scam, spam, safe
print(softmax(logits).round(3))        # [0.659 0.242 0.099]
```

> **Difference:** **sigmoid vs softmax.** Sigmoid squashes one number into 0 to 1 and is used when there are two classes (scam or not) or when several labels can be true at once (a message can be "urgent" and "financial"). Softmax works on a vector and makes the classes compete, so the probabilities sum to 1. Use it when exactly one class is correct (scam, spam or safe).

> **Difference:** **logits vs probabilities.** Logits are the raw, unbounded outputs of the last linear layer, for example `[2.0, 1.0, 0.1]`. Probabilities are what you get after sigmoid or softmax, for example `[0.659, 0.242, 0.099]`. PyTorch loss functions such as `nn.CrossEntropyLoss` and `nn.BCEWithLogitsLoss` expect **logits**, not probabilities.

> **Tip:** Default choices that work almost always: ReLU (or GELU) in hidden layers; no activation on the output of a regression model; one logit plus `BCEWithLogitsLoss` for binary classification; one logit per class plus `CrossEntropyLoss` for multi-class.

> **In one line:** Activation functions bend the output of each layer so that stacked layers can learn non-linear patterns; ReLU and GELU are the modern defaults for hidden layers, and sigmoid or softmax turn the final scores into probabilities.

## 38.4 Multilayer networks and the forward pass

### Layers as matrix multiplication

A **fully connected** (or **dense**, or **linear**) layer connects every input to every neuron. If a layer has 3 inputs and 4 neurons, it has a 3 × 4 weight matrix and 4 biases. Computing all four neurons at once is one matrix multiplication:

```text
 input x        weights W            bias b       output z
 (1 × 3)   @    (3 × 4)        +     (1 × 4)   =   (1 × 4)

 [x1 x2 x3] @ ┌ w11 w12 w13 w14 ┐ + [b1 b2 b3 b4] = [z1 z2 z3 z4]
              │ w21 w22 w23 w24 │
              └ w31 w32 w33 w34 ┘
```

A **multilayer perceptron (MLP)** is a stack of such layers with activations between them. It is the simplest deep network.

```text
    input layer       hidden layer 1     hidden layer 2     output layer
    (3 features)      (4 neurons)        (4 neurons)        (1 neuron)

        x1 ─────┬──────► h1 ─────┬──────► g1 ─────┐
                ├──────► h2 ─────┼──────► g2 ─────┼─────► ŷ (probability)
        x2 ─────┼──────► h3 ─────┼──────► g3 ─────┤
                └──────► h4 ─────┴──────► g4 ─────┘
        x3 ─────┘
         (every input connects to every neuron in the next layer)
```

### The forward pass

Running inputs through the network from left to right to get a prediction is the **forward pass**:

```text
z1 = x  @ W1 + b1      h  = relu(z1)       # hidden layer 1
z2 = h  @ W2 + b2      g  = relu(z2)       # hidden layer 2
z3 = g  @ W3 + b3      ŷ  = sigmoid(z3)    # output
```

### Batches and shapes

In practice you never feed one example at a time. You stack many examples into a **batch**, a matrix with one row per example. The same code works because matrix multiplication handles all rows at once, which is exactly what GPUs are good at.

```python
import numpy as np

rng = np.random.default_rng(0)

batch_size, n_in, n_hidden, n_out = 32, 3, 4, 1

X = rng.normal(size=(batch_size, n_in))      # (32, 3): 32 messages, 3 features
W1 = rng.normal(size=(n_in, n_hidden))       # (3, 4)
b1 = np.zeros(n_hidden)                      # (4,) broadcast over the batch
W2 = rng.normal(size=(n_hidden, n_out))      # (4, 1)
b2 = np.zeros(n_out)                         # (1,)

h = np.maximum(0, X @ W1 + b1)               # (32, 4)  ReLU hidden layer
logits = h @ W2 + b2                         # (32, 1)
probs = 1 / (1 + np.exp(-logits))            # (32, 1)  one probability per row

print(X.shape, h.shape, probs.shape)         # (32, 3) (32, 4) (32, 1)
```

> **Tip:** Most deep learning bugs are shape bugs. Write the shape of every tensor as a comment next to the line that creates it, like the code above. When something breaks, print `.shape` at each step before you look anywhere else.

### Counting parameters

Each linear layer from `n_in` to `n_out` has `n_in * n_out` weights plus `n_out` biases. The network above has `3*4 + 4 + 4*1 + 1 = 21` parameters. GPT-style models have billions, but each one is still just a weight or bias in a layer like this. These are the knobs on the mixing desk.

| Layer | Weights | Biases | Total |
|---|---|---|---|
| Linear(3 → 4) | 12 | 4 | 16 |
| Linear(4 → 1) | 4 | 1 | 5 |
| **Network** | | | **21** |

> **Difference:** **parameters vs hyperparameters.** Parameters are the weights and biases the network learns during training. Hyperparameters are choices you make before training: number of layers, neurons per layer, learning rate, batch size, number of epochs, dropout rate. Training changes parameters; you (or a tuning tool) change hyperparameters.

### Width, depth and the universal approximation theorem

The **universal approximation theorem** says that an MLP with one hidden layer and enough neurons can approximate any continuous function as closely as you like. That sounds as if one wide layer is enough. In practice, **deeper** networks reach the same accuracy with far fewer neurons, because each layer reuses the features of the layer before. That is why modern networks are deep rather than extremely wide.

> **In one line:** A multilayer network is a chain of matrix multiplications with activations between them, and the forward pass runs a batch of inputs through that chain to produce predictions.

## 38.5 Loss functions

### What a loss function is

A **loss function** (also called a cost function or objective) takes the model's prediction and the correct answer and returns one number: how wrong the model is. A loss of 0 means perfect. Training means changing the weights to make this number smaller. On the mixing desk, the loss is the teacher's score for how far the sound is from the target song.

The loss must be **differentiable** (it must have a slope everywhere, or almost everywhere), because backpropagation needs its derivative. That is why we train on cross-entropy instead of directly on accuracy: accuracy jumps in steps and has no useful slope.

> **Difference:** **loss vs metric.** The loss is what the optimiser minimises; it must be smooth and differentiable, for example cross-entropy. A metric is what humans care about and report, for example accuracy, recall or F1 (Chapter 37). You train on the loss and judge the model on metrics. They usually move together, but not always.

### Mean squared error for regression

For predicting a number (delivery time, stock count in Pillpoint), use **mean squared error (MSE)**: the average of the squared differences.

```text
MSE = (1/n) * Σ (prediction - target)²
```

Squaring makes all errors positive and punishes large errors more. **Mean absolute error (MAE, L1 loss)** uses absolute values instead and is less sensitive to outliers. **Huber loss** (`nn.SmoothL1Loss` / `nn.HuberLoss` in PyTorch) behaves like MSE for small errors and MAE for large ones.

### Binary cross-entropy for two classes

For a yes/no prediction such as "is this message a scam?", the model outputs a probability `p` and the true label `y` is 0 or 1. **Binary cross-entropy (BCE)** is:

```text
BCE = -[ y * log(p) + (1 - y) * log(1 - p) ]
```

Only one term is active for each example. If `y = 1`, the loss is `-log(p)`. If the model says `p = 0.99`, the loss is 0.01 (small). If it says `p = 0.01`, the loss is 4.6 (large). Cross-entropy punishes confident wrong answers very heavily, which is exactly what you want.

| True label | Predicted p (scam) | Loss |
|---|---|---|
| 1 (scam) | 0.99 | 0.010 |
| 1 (scam) | 0.70 | 0.357 |
| 1 (scam) | 0.50 | 0.693 |
| 1 (scam) | 0.01 | 4.605 |
| 0 (safe) | 0.01 | 0.010 |

### Categorical cross-entropy for many classes

For one-of-many classes, the model outputs logits, softmax turns them into probabilities, and the loss is `-log` of the probability given to the correct class:

```python
import numpy as np

logits = np.array([2.0, 1.0, 0.1])          # scam, spam, safe
probs = np.exp(logits - logits.max())
probs /= probs.sum()                        # [0.659, 0.242, 0.099]

true_class = 0                              # the message really is a scam
loss = -np.log(probs[true_class])
print(round(loss, 3))                       # 0.417
```

In PyTorch, `nn.CrossEntropyLoss` combines softmax and the log in one numerically stable step, so you pass it raw logits and integer class labels.

> **Common mistake:** Applying `softmax` (or `sigmoid`) yourself and then passing the probabilities to `nn.CrossEntropyLoss` (or `nn.BCEWithLogitsLoss`). The loss function applies its own softmax, so you end up applying it twice. The model still trains, but more slowly and with worse results. Pass logits to the loss; apply softmax only when you want to show probabilities to a user.

### Choosing the loss

| Task | Output layer | PyTorch loss | Target format |
|---|---|---|---|
| Regression (one number) | `Linear(..., 1)`, no activation | `nn.MSELoss()` or `nn.L1Loss()` | float tensor, shape `(N, 1)` |
| Binary classification | `Linear(..., 1)` producing a logit | `nn.BCEWithLogitsLoss()` | float 0.0 / 1.0, shape `(N, 1)` |
| Multi-class (one correct) | `Linear(..., C)` producing C logits | `nn.CrossEntropyLoss()` | integer class index, shape `(N,)` |
| Multi-label (many can be true) | `Linear(..., C)` producing C logits | `nn.BCEWithLogitsLoss()` | float 0/1 per label, shape `(N, C)` |

> **Tip:** At the very start of training, a multi-class classifier with C classes should have a loss close to `ln(C)`, because a random model gives each class about `1/C` probability. For 10 classes that is about 2.30. If your first loss is 50, something is wrong with your outputs, labels or initialisation.

> **In one line:** The loss function scores how wrong the model is with one differentiable number: MSE for numbers, binary cross-entropy for yes/no, and cross-entropy for one-of-many classes.

## 38.6 Backpropagation explained step by step

### The question backpropagation answers

The network has thousands or millions of weights. After a forward pass you know the loss. For each weight you need to know: **if I increase this weight a tiny bit, does the loss go up or down, and by how much?** That number is the **partial derivative** of the loss with respect to the weight, written `∂L/∂w`. All of these derivatives together form the **gradient**.

Once you have the gradient, **gradient descent** (Chapter 36) updates every weight a small step in the direction that lowers the loss:

```text
w_new = w_old - learning_rate * ∂L/∂w
```

**Backpropagation** (short for "backward propagation of errors") is the algorithm that computes all of these derivatives efficiently. It uses the **chain rule** from calculus and works backwards from the loss to the first layer, reusing intermediate results so that the backward pass costs about the same as the forward pass.

> **Analogy:** On the mixing desk, the teacher does not test each knob separately by turning it and replaying the song (that would take millions of replays). Instead, she traces the sound backwards: the output speaker was too loud, so the master fader contributed this much, so each channel feeding it contributed that much, and so on back to every knob. One backward trace tells every knob which way to turn.

### The chain rule in one picture

If `L` depends on `p`, `p` depends on `z`, and `z` depends on `w`, then a small change in `w` ripples through the chain. The chain rule says you multiply the local slopes:

```text
 w ──► z = w*x + b ──► p = sigmoid(z) ──► L = BCE(p, y)

 ∂L/∂w  =  ∂L/∂p  *  ∂p/∂z  *  ∂z/∂w
           (loss)   (activation) (linear)
```

Each arrow has a simple local derivative. Backpropagation computes them from right to left and multiplies as it goes.

### A worked example with one neuron

Take one neuron with one input. Numbers:

```text
input x = 2.0    weight w = 0.5    bias b = 0.0    true label y = 1
learning rate = 0.1
```

**Step 1: forward pass.**

```text
z = w*x + b       = 0.5 * 2.0 + 0      = 1.0
p = sigmoid(z)    = 1 / (1 + e^-1.0)   = 0.731
L = -log(p)       (because y = 1)      = 0.313
```

**Step 2: local derivatives.** Three useful facts:

```text
∂L/∂p = -(y/p) + (1-y)/(1-p)           (derivative of BCE)
∂p/∂z = p * (1 - p)                    (derivative of sigmoid)
∂z/∂w = x        ∂z/∂b = 1             (derivative of w*x + b)
```

When you multiply the first two together, the expression simplifies neatly:

```text
∂L/∂z = ∂L/∂p * ∂p/∂z = p - y
```

This `p - y` result ("prediction minus target") is why sigmoid with BCE, and softmax with cross-entropy, are such a good pair. It is also why PyTorch fuses them into one loss.

**Step 3: backward pass.**

```text
∂L/∂z = p - y       = 0.731 - 1      = -0.269
∂L/∂w = ∂L/∂z * x   = -0.269 * 2.0   = -0.538
∂L/∂b = ∂L/∂z * 1   = -0.269
```

The gradient for `w` is negative. That means increasing `w` lowers the loss.

**Step 4: update.**

```text
w_new = 0.5 - 0.1 * (-0.538) = 0.554
b_new = 0.0 - 0.1 * (-0.269) = 0.027
```

**Step 5: check.** With only the new `w` (ignoring the bias change), `z = 1.108`, `p = 0.752` and the loss drops from 0.313 to 0.285. The model is a little less wrong. Repeat this thousands of times over many examples and you have training.

### Backpropagation through a hidden layer

With a hidden layer, the chain is longer, but each step is the same idea. The gradient flowing into a layer's output is multiplied by the layer's local derivative and passed further back.

```text
 FORWARD  ─────────────────────────────────────────────────────►
   X ──► z1 = X@W1+b1 ──► h = tanh(z1) ──► z2 = h@W2+b2 ──► p ──► L

 BACKWARD ◄─────────────────────────────────────────────────────
   dz2 = p - y                       (sigmoid + BCE shortcut)
   dW2 = h.T @ dz2                   (how W2 affected the loss)
   dh  = dz2 @ W2.T                  (blame passed back to h)
   dz1 = dh * (1 - h²)               (through tanh's slope)
   dW1 = X.T @ dz1                   (how W1 affected the loss)
```

Notice two patterns:

- The gradient for a weight matrix is **(input to that layer, transposed) @ (gradient at its output)**.
- The gradient passed back to the previous layer is **(gradient at the output) @ (weights, transposed)**, then multiplied by the activation's slope.

### A full network trained from scratch in NumPy

Here is a complete 2-4-1 network that learns XOR, the problem a single perceptron could not solve. Every line of the forward and backward pass is written by hand.

```python
import numpy as np

rng = np.random.default_rng(42)

# The XOR data set: 4 examples, 2 features each
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
y = np.array([[0], [1], [1], [0]], dtype=float)

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

# Layer sizes: 2 inputs -> 4 hidden -> 1 output
W1 = rng.normal(0, 1, size=(2, 4))
b1 = np.zeros((1, 4))
W2 = rng.normal(0, 1, size=(4, 1))
b2 = np.zeros((1, 1))

lr = 0.5
for epoch in range(5001):
    # ---- forward pass ----
    z1 = X @ W1 + b1          # (4, 4)
    h = np.tanh(z1)           # hidden activations
    z2 = h @ W2 + b2          # (4, 1) logits
    p = sigmoid(z2)           # probabilities

    # binary cross-entropy loss, averaged over the batch
    eps = 1e-9                # avoids log(0)
    loss = -np.mean(y * np.log(p + eps) + (1 - y) * np.log(1 - p + eps))

    # ---- backward pass ----
    n = X.shape[0]
    dz2 = (p - y) / n                 # dL/dz2 for sigmoid + BCE (mean over batch)
    dW2 = h.T @ dz2                   # (4, 1)
    db2 = dz2.sum(axis=0, keepdims=True)
    dh = dz2 @ W2.T                   # (4, 4)
    dz1 = dh * (1 - h ** 2)           # tanh'(z) = 1 - tanh(z)^2
    dW1 = X.T @ dz1                   # (2, 4)
    db1 = dz1.sum(axis=0, keepdims=True)

    # ---- update (gradient descent) ----
    W1 -= lr * dW1
    b1 -= lr * db1
    W2 -= lr * dW2
    b2 -= lr * db2

    if epoch % 1000 == 0:
        print(f"epoch {epoch:4d}  loss {loss:.4f}")

print(np.round(p.ravel(), 3))
```

Output:

```text
epoch    0  loss 0.8299
epoch 1000  loss 0.0055
epoch 2000  loss 0.0024
epoch 3000  loss 0.0015
epoch 4000  loss 0.0011
epoch 5000  loss 0.0009
[0.    0.999 0.999 0.001]
```

The network predicts 0, 1, 1, 0: XOR is solved. This is the whole idea of deep learning. Everything else in this chapter (PyTorch, CNNs, Adam, GPUs) makes this loop faster, larger and more stable.

> **Try it:** Save the code as `xor.py` and run `python xor.py`. Then remove the `np.tanh` (use `h = z1`) and run again. The loss stays near 0.69 (`ln 2`) forever, because without the activation the network is linear and cannot solve XOR.

> **Note:** You will almost never write backward passes by hand again. PyTorch's **autograd** (section 38.11) records every operation in the forward pass and runs exactly this backward calculation for you when you call `loss.backward()`. Writing it once by hand is what lets you debug it later.

> **Difference:** **backpropagation vs gradient descent.** Backpropagation computes the gradient: how much each weight contributed to the loss. Gradient descent (or another optimiser) uses that gradient to change the weights. One answers "which way is downhill?", the other takes the step.

> **Common mistake:** Saying "the network backpropagates to learn" as if backprop were the whole of learning. Backprop only computes gradients. Without an optimiser step nothing changes, and with a bad learning rate the step can make things worse. When training fails, check both parts separately.

> **In one line:** Backpropagation uses the chain rule to compute, from the loss backwards, how much every weight contributed to the error, so an optimiser can adjust every weight at once.

## 38.7 Optimisers: SGD, momentum and Adam

### Stochastic gradient descent

Plain **gradient descent** computes the gradient on the whole data set before every step. With a million images, that is far too slow. **Stochastic gradient descent (SGD)** computes the gradient on one small random batch (say 32 or 64 examples) and steps immediately. The gradient is noisy, but you take thousands of cheap steps instead of a few expensive ones, and the noise can even help escape poor regions.

```text
for each batch:
    g = gradient of loss on this batch
    w = w - lr * g
```

> **Difference:** **batch gradient descent vs stochastic vs mini-batch.** Batch gradient descent uses all the data per step: accurate but slow. Pure stochastic gradient descent uses one example per step: very noisy. Mini-batch gradient descent uses a small batch, the practical middle ground. In deep learning, "SGD" almost always means mini-batch SGD.

### Momentum

Imagine the loss surface as a long, narrow valley. SGD bounces from wall to wall and moves slowly along the valley floor. **Momentum** keeps a running average of past gradients (a velocity) and moves in that direction, like a heavy ball rolling downhill. Bounces cancel out; consistent directions build speed.

```text
v = beta * v + g          # beta is usually 0.9
w = w - lr * v
```

### Adam

Some weights get large gradients and some get tiny ones. A single learning rate is too big for the first group and too small for the second. **Adam** (Adaptive Moment Estimation, Diederik Kingma and Jimmy Ba, 2014) keeps two running averages per weight: the mean of gradients (like momentum) and the mean of squared gradients (how large they usually are). It divides one by the square root of the other, so each weight effectively gets its own step size.

```text
m = beta1 * m + (1 - beta1) * g          # average direction  (beta1 = 0.9)
v = beta2 * v + (1 - beta2) * g²         # average magnitude  (beta2 = 0.999)
m_hat = m / (1 - beta1^t)                # correct the start-up bias
v_hat = v / (1 - beta2^t)
w = w - lr * m_hat / (sqrt(v_hat) + eps)
```

Here are the three optimisers on a badly scaled bowl, where one direction is 100 times steeper than the other:

```python
import numpy as np

# A badly scaled bowl: loss = 0.5 * (10 * w1^2 + 0.1 * w2^2)
scale = np.array([10.0, 0.1])

def grad(w):
    return scale * w            # derivative of the loss above

def loss(w):
    return 0.5 * np.sum(scale * w ** 2)

def run(name, step_fn, steps=100):
    w = np.array([1.0, 1.0])
    state = {}
    for t in range(1, steps + 1):
        w = step_fn(w, grad(w), state, t)
    print(f"{name:9s} loss after {steps} steps: {loss(w):.6f}")

def sgd(w, g, s, t, lr=0.15):
    return w - lr * g

def momentum(w, g, s, t, lr=0.15, beta=0.9):
    s["v"] = beta * s.get("v", 0) + g          # running sum of past gradients
    return w - lr * s["v"]

def adam(w, g, s, t, lr=0.1, b1=0.9, b2=0.999, eps=1e-8):
    s["m"] = b1 * s.get("m", 0) + (1 - b1) * g        # mean of gradients
    s["v"] = b2 * s.get("v", 0) + (1 - b2) * g ** 2   # mean of squared gradients
    m_hat = s["m"] / (1 - b1 ** t)                    # bias correction
    v_hat = s["v"] / (1 - b2 ** t)
    return w - lr * m_hat / (np.sqrt(v_hat) + eps)

run("SGD", sgd)
run("Momentum", momentum)
run("Adam", adam)
```

```text
SGD       loss after 100 steps: 0.002433
Momentum  loss after 100 steps: 0.000006
Adam      loss after 100 steps: 0.000044
```

Plain SGD cannot raise its learning rate (the steep direction would explode), so it crawls along the flat direction. Momentum and Adam both fix this.

### AdamW and weight decay

**Weight decay** pulls every weight slightly towards zero at each step. It is a form of L2 regularisation (Chapter 37) that discourages very large weights and reduces overfitting. In the original Adam, weight decay was mixed into the adaptive gradient and behaved poorly. **AdamW** (Ilya Loshchilov and Frank Hutter) applies the decay separately. AdamW is the standard optimiser for transformers and a strong default for almost everything.

| Optimiser | Typical learning rate | Strengths | Use when |
|---|---|---|---|
| SGD | 0.01 to 0.1 | Simple; often generalises very well | Rarely alone today |
| SGD + momentum (0.9) | 0.01 to 0.1 | Strong for CNNs with a good schedule | Image models trained for a long time |
| Adam | 1e-3 | Works out of the box on most problems | Quick experiments, small models |
| AdamW | 1e-3 (small models), 1e-5 to 5e-5 (fine-tuning transformers) | Adam with correct weight decay | Default for most new work and all transformers |

```python
import torch

model = torch.nn.Linear(10, 1)

sgd = torch.optim.SGD(model.parameters(), lr=0.05, momentum=0.9)
adam = torch.optim.Adam(model.parameters(), lr=1e-3)
adamw = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)
```

> **Difference:** **momentum vs Adam.** Momentum smooths the direction of travel using past gradients, with one learning rate for every weight. Adam also smooths the direction, and additionally scales each weight's step by how large its gradients usually are, so rarely updated weights move more and noisy weights move less.

> **Tip:** Start with AdamW and a learning rate of `1e-3` for a model you train from scratch, or `2e-5` to `5e-5` when fine-tuning a pre-trained transformer. Change the optimiser only when you have a reason.

> **In one line:** An optimiser turns gradients into weight updates; SGD takes plain steps, momentum adds velocity, and Adam/AdamW give every weight its own adaptive step size.

> **From the past:** Adam was published in 2014 and quickly became the default optimiser in deep learning. In 2018 three researchers at Google, **Sashank Reddi, Satyen Kale and Sanjiv Kumar**, published "On the Convergence of Adam and Beyond", which won a best paper award at the ICLR conference. They showed that the original proof that Adam always reaches a good answer contained a mistake, and they built a simple problem on which Adam settles on the wrong answer. They proposed a fix called AMSGrad. In everyday training Adam kept working well, and it is still the usual first choice. The lesson for you: even the most popular default is a tool with known weak spots, so watch your loss curves instead of assuming the optimiser will always find its way.

## 38.8 Learning rate, schedules, batches and epochs

### The learning rate is the most important hyperparameter

The **learning rate** is the size of each step. On the mixing desk, it is how far you turn each knob after each piece of feedback.

```text
 loss                     loss                      loss
  │\                       │\    /\    /             │ \  /\  /\
  │ \                      │ \  /  \  /              │  \/  \/  \  /\
  │  \                     │  \/    \/               │            \/  \/\
  │   \____                │   (bouncing)            │      (diverges,
  │        \______         │                         │       loss = NaN)
  └──────────────► steps   └──────────────► steps    └──────────────► steps
   good learning rate        too high                  far too high

  too low: the curve goes down, but so slowly that training never finishes
```

| Symptom | Likely cause |
|---|---|
| Loss decreases very slowly and steadily | Learning rate too low |
| Loss falls, then jumps around without improving | Learning rate too high |
| Loss becomes `nan` or `inf` | Learning rate far too high (or a bug such as `log(0)`) |
| Loss falls fast, then plateaus | Normal; a schedule that lowers the rate helps |

### Learning rate schedules

A large learning rate helps early (make fast progress), a small one helps late (settle into a good minimum). A **learning rate schedule** changes the rate during training.

- **Step decay:** multiply the rate by 0.1 every N epochs.
- **Cosine annealing:** lower the rate smoothly along a cosine curve to near zero.
- **Warmup:** start with a tiny rate and increase it linearly for the first few hundred or thousand steps. Transformers almost always use warmup, because Adam's statistics are unreliable in the first steps.
- **One-cycle:** warm up to a peak, then anneal down. Often trains fast.
- **Reduce on plateau:** lower the rate when the validation loss stops improving.

```text
 learning rate
  │      ________
  │     /        `--.__                 warmup + cosine decay
  │    /               `--.__           (the usual LLM schedule)
  │   /                      `--.__
  │  /                              `--.___
  │ /                                       `----
  └─────────────────────────────────────────────► steps
   warmup      main training             end
```

```python
import torch
from torch.optim.lr_scheduler import CosineAnnealingLR, OneCycleLR

model = torch.nn.Linear(10, 1)
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3)

# Option 1: cosine decay over 20 epochs; call scheduler.step() once per epoch
scheduler = CosineAnnealingLR(optimizer, T_max=20)

# Option 2: one-cycle over the whole run; call scheduler.step() once per batch
# scheduler = OneCycleLR(optimizer, max_lr=1e-2, total_steps=20 * 100)
```

> **Common mistake:** Calling `scheduler.step()` in the wrong place. Some schedulers expect one call per epoch (`CosineAnnealingLR` with `T_max` in epochs, `StepLR`), others one call per batch (`OneCycleLR` with `total_steps`). Calling a per-batch scheduler per epoch means the rate barely changes; the reverse finishes the schedule in the first epoch. Also call `optimizer.step()` before `scheduler.step()`.

### Batches, steps and epochs

| Term | Meaning | Example (10,000 messages, batch size 32) |
|---|---|---|
| **Batch** (mini-batch) | The group of examples used for one gradient step | 32 messages |
| **Step** (iteration) | One forward pass, backward pass and update on one batch | 1 step |
| **Epoch** | One full pass through the whole training set | 10,000 / 32 = 313 steps |

Training for 10 epochs here means 3,130 steps. Large language models are trained for only one or two epochs over trillions of tokens, so for them people count steps or tokens instead of epochs.

> **Difference:** **epoch vs step vs batch.** A batch is a group of examples. A step is one update using one batch. An epoch is enough steps to see every training example once. Learning rate schedules and logging can be defined per step or per epoch, so always check which one a tool expects.

### Choosing the batch size

- **Bigger batches** give smoother gradients and use the GPU more efficiently, but need more memory, and very large batches can generalise slightly worse unless you raise the learning rate too.
- **Smaller batches** fit in less memory and add helpful noise, but each epoch takes more steps.
- Common sizes are powers of two: 16, 32, 64, 128, 256. Start with 32 or 64 and go as large as your GPU memory allows for speed.
- If you change the batch size a lot, adjust the learning rate too. A common rule of thumb is to scale the learning rate roughly in proportion to the batch size.

> **Tip:** If a batch does not fit in GPU memory, use **gradient accumulation**: run several small batches, add their gradients together (do not call `zero_grad` between them), then do one optimiser step. Four batches of 16 behave almost like one batch of 64.

> **In one line:** The learning rate sets the step size and is the first thing to tune; a schedule changes it over time, a batch is the data for one step, and an epoch is one pass over all the training data.

## 38.9 Initialisation, normalisation and dropout

These three ideas keep a deep network trainable and stop it from memorising the training data.

### Weight initialisation

Before training, every weight needs a starting value. This matters more than it seems.

- **All zeros** is a disaster: every neuron in a layer computes the same thing, receives the same gradient and stays identical forever. This is called the **symmetry problem**. Random starting values break the symmetry.
- **Random values that are too large** make activations grow layer after layer until they overflow (exploding activations and gradients).
- **Random values that are too small** make activations shrink towards zero layer after layer (vanishing signals).

The goal is to keep the spread (variance) of the signal roughly the same from layer to layer. Two standard recipes do this:

| Scheme | Spread of the random weights | Best with |
|---|---|---|
| **Xavier / Glorot** (Xavier Glorot and Yoshua Bengio, 2010) | Based on the number of inputs and outputs of the layer | tanh, sigmoid |
| **He / Kaiming** (Kaiming He and colleagues, 2015) | Variance `2 / n_inputs` | ReLU and its variants |

PyTorch layers already use a sensible Kaiming-style initialisation by default, so you rarely change it. When you do, it looks like this:

```python
import torch.nn as nn

layer = nn.Linear(256, 128)
nn.init.kaiming_normal_(layer.weight, nonlinearity="relu")  # He initialisation
nn.init.zeros_(layer.bias)                                   # biases can start at 0

# Apply a rule to every Linear layer in a model
def init_weights(module):
    if isinstance(module, nn.Linear):
        nn.init.xavier_uniform_(module.weight)
        nn.init.zeros_(module.bias)

model = nn.Sequential(nn.Linear(10, 32), nn.Tanh(), nn.Linear(32, 1))
model.apply(init_weights)   # .apply() visits every sub-module
```

> **Note:** The trailing underscore in `kaiming_normal_` and `zeros_` is a PyTorch convention: it means the function changes the tensor **in place** instead of returning a new one.

### Batch normalisation

As earlier layers change during training, the inputs to later layers keep shifting, which makes training slower and more sensitive to the learning rate. **Batch normalisation** (Sergey Ioffe and Christian Szegedy, 2015) fixes this by normalising each feature across the batch: subtract the batch mean, divide by the batch standard deviation, then apply a learned scale and shift.

```text
             for each feature (column), across the batch (rows):
 x ──► x_hat = (x - batch_mean) / sqrt(batch_var + eps) ──► y = gamma*x_hat + beta
                                                         (gamma, beta are learned)
```

Batch norm lets you use higher learning rates and made very deep CNNs (such as ResNet) practical. It has one quirk: it behaves differently in training and evaluation. During training it uses the current batch's statistics; during evaluation it uses running averages collected during training. That is one reason `model.eval()` matters (section 38.14).

### Layer normalisation

**Layer normalisation** (Jimmy Ba, Jamie Kiros and Geoffrey Hinton, 2016) normalises across the features of **each single example** instead of across the batch. It does not depend on the batch size and behaves the same in training and evaluation. That makes it the right choice for sequences of different lengths and for transformers, where every block contains layer norm. Many recent LLMs use a simpler variant called **RMSNorm**, which skips subtracting the mean.

```text
           batch norm                          layer norm
       features ►                           features ►
     ┌───┬───┬───┬───┐                    ┌───┬───┬───┬───┐
 ex1 │ ▓ │   │   │   │                ex1 │ ▓ │ ▓ │ ▓ │ ▓ │ ◄ normalise
 ex2 │ ▓ │   │   │   │                ex2 │   │   │   │   │   this row
 ex3 │ ▓ │   │   │   │                ex3 │   │   │   │   │
     └───┴───┴───┴───┘                    └───┴───┴───┴───┘
       ▲ normalise this column
         across the batch
```

> **Difference:** **batch norm vs layer norm.** Batch norm normalises each feature using statistics across the examples in the batch; it works best with large batches and is the classic choice for CNNs. Layer norm normalises across the features of each example on its own; it does not care about batch size or sequence length and is the standard in transformers and RNNs.

```python
import torch
import torch.nn as nn

x = torch.randn(32, 64)            # batch of 32 examples, 64 features

bn = nn.BatchNorm1d(64)            # one mean/variance per feature, across the batch
ln = nn.LayerNorm(64)              # one mean/variance per example, across features

print(bn(x).mean(dim=0)[:3])       # close to 0 for each feature (column)
print(ln(x).mean(dim=1)[:3])       # close to 0 for each example (row)
```

### Dropout

**Dropout** (Nitish Srivastava, Geoffrey Hinton and colleagues) randomly sets a fraction of a layer's outputs to zero during each training step, for example 20% or 50%. The network cannot rely on any single neuron, so it learns redundant, more general features. This reduces **overfitting** (memorising the training data, Chapter 37).

```text
 training step 1:   h1  h2  ✗   h4  ✗   h6     (random neurons dropped)
 training step 2:   ✗   h2  h3  h4  h5  ✗      (different ones each step)
 evaluation:        h1  h2  h3  h4  h5  h6     (all neurons, no dropout)
```

During evaluation, dropout is switched off. PyTorch uses "inverted dropout": it scales the surviving outputs up during training (by `1 / (1 - p)`), so nothing needs rescaling at evaluation time.

```python
import torch
import torch.nn as nn

drop = nn.Dropout(p=0.5)           # drop 50% of values during training
x = torch.ones(1, 8)

drop.train()                       # training mode: dropout is active
print(drop(x))                     # about half are 0, the rest are 2.0

drop.eval()                        # evaluation mode: dropout does nothing
print(drop(x))                     # all ones
```

> **Common mistake:** Forgetting to call `model.eval()` before evaluating or serving a model. Dropout keeps dropping neurons and batch norm keeps using batch statistics, so predictions become random-looking and worse than your validation numbers. Always call `model.eval()` before inference and `model.train()` before training again.

### Other ways to fight overfitting

| Technique | What it does |
|---|---|
| More data | The best cure for overfitting when you can get it |
| **Data augmentation** | Create varied copies of training examples (flip, crop, rotate images; paraphrase text) |
| Weight decay | Pull weights towards zero (AdamW's `weight_decay`) |
| Dropout | Randomly disable neurons during training |
| **Early stopping** | Stop training when validation loss stops improving and keep the best checkpoint |
| Smaller model | Fewer parameters, less capacity to memorise |
| Transfer learning | Start from features learned on a large data set (section 38.19) |

> **In one line:** Good initialisation keeps signals at a healthy size, normalisation keeps each layer's inputs stable, and dropout plus weight decay stop the network from memorising its training data.

## 38.10 PyTorch from zero: tensors

> **The problem it solved:** Before about 2015, deep learning research used tools such as Theano (from Yoshua Bengio's lab in Montreal), Caffe and the Lua-based Torch. Google released **TensorFlow** in 2015. Early TensorFlow used a "define then run" style: you first built a static graph, then ran it in a session, which made debugging hard because you could not just print a value in the middle. Meta (then Facebook) AI Research released **PyTorch** in 2016 and 2017. It ran operations immediately, like normal Python and NumPy ("define by run" or **eager execution**), and built the gradient graph on the fly. You could use `print`, `if` statements and a normal debugger. Researchers moved to it quickly, and today most research papers and most open models on Hugging Face are written in PyTorch. In 2022 PyTorch moved to the independent PyTorch Foundation under the Linux Foundation.

### Installing PyTorch

The correct install command depends on your operating system and GPU, so copy it from the selector on the official site, pytorch.org. A CPU-only or Mac install is usually just:

```bash
# Create a project and a virtual environment (Chapter 26 covers uv and venv)
mkdir scamshield-dl && cd scamshield-dl
uv venv && source .venv/bin/activate      # or: python3 -m venv .venv

# Install PyTorch (check pytorch.org for the exact command for your CUDA version)
uv pip install torch torchvision

# Check it works
python -c "import torch; print(torch.__version__, torch.cuda.is_available())"
```

> **Tip:** If you have no NVIDIA GPU, use **Google Colab** (Chapter 36): choose *Runtime → Change runtime type → GPU*. PyTorch is already installed there, and the free tier is enough for every example in this chapter.

### What a tensor is

A **tensor** is a multi-dimensional array of numbers, like a NumPy array, with two extra powers: it can live on a GPU, and it can track gradients.

```text
 scalar        vector           matrix              3D tensor
 (0 dims)      (1 dim)          (2 dims)            (3 dims)
                                                    ┌─────────┐
   7          [1, 2, 3]       ┌ 1 2 3 ┐            ┌┴────────┐│
                              └ 4 5 6 ┘            │ 1 2 3   ││
 shape ()     shape (3,)      shape (2, 3)         │ 4 5 6   ├┘
                                                   └─────────┘
                                                   shape (2, 2, 3)
```

| Data | Typical tensor shape |
|---|---|
| A batch of tabular rows | `(batch, features)`, e.g. `(32, 10)` |
| A batch of colour images | `(batch, channels, height, width)`, e.g. `(32, 3, 224, 224)` |
| A batch of token IDs | `(batch, sequence_length)`, e.g. `(8, 128)` |
| A batch of token embeddings | `(batch, sequence_length, embedding_dim)`, e.g. `(8, 128, 768)` |

### Creating tensors

```python
import numpy as np
import torch

a = torch.tensor([[1.0, 2.0], [3.0, 4.0]])   # from a Python list
z = torch.zeros(2, 3)                        # 2x3 of zeros
o = torch.ones(2, 3)
r = torch.rand(2, 3)                         # uniform random in [0, 1)
n = torch.randn(2, 3)                        # normal random, mean 0, std 1
s = torch.arange(0, 10, 2)                   # tensor([0, 2, 4, 6, 8])
l = torch.linspace(0, 1, 5)                  # 5 evenly spaced values from 0 to 1

print(a.shape, a.dtype, a.device)            # torch.Size([2, 2]) torch.float32 cpu

torch.manual_seed(42)                        # make random numbers repeatable
```

### Data types

| dtype | Meaning | Used for |
|---|---|---|
| `torch.float32` | 32-bit float (the default) | Weights, inputs, most training |
| `torch.float16` / `torch.bfloat16` | 16-bit floats | Mixed precision training, inference (section 38.20) |
| `torch.int64` (`torch.long`) | 64-bit integer | Class labels, token IDs, indices |
| `torch.bool` | True/False | Masks |

```python
labels = torch.tensor([0, 2, 1])             # int64 by default: right for CrossEntropyLoss
x = torch.tensor([1, 2, 3]).float()          # convert to float32
h = x.to(torch.float16)                      # convert to half precision
```

### Operations, shapes and broadcasting

```python
import torch

x = torch.randn(4, 3)
w = torch.randn(3, 2)

y = x @ w                     # matrix multiply: (4,3) @ (3,2) -> (4,2)
y = torch.matmul(x, w)        # same thing
e = x * 2 + 1                 # element-wise maths
m = x.mean(dim=0)             # mean of each column -> shape (3,)
s = x.sum(dim=1)              # sum of each row     -> shape (4,)
big = x.max(dim=1)            # values and indices of each row's maximum
pred = x.argmax(dim=1)        # index of the largest value in each row -> (4,)

# Reshaping
v = torch.arange(12)          # shape (12,)
v.reshape(3, 4)               # shape (3, 4)
v.view(2, -1)                 # shape (2, 6): -1 means "work it out"
v.reshape(3, 4).T             # transpose -> (4, 3)
v.unsqueeze(0).shape          # add a dimension at the front -> (1, 12)
torch.zeros(1, 12, 1).squeeze().shape   # remove size-1 dimensions -> (12,)

img = torch.rand(224, 224, 3)            # height, width, channels (how images load)
img = img.permute(2, 0, 1)               # reorder to (3, 224, 224) as PyTorch expects

# Broadcasting: a (4,3) tensor plus a (3,) tensor adds the row to every row
bias = torch.tensor([1.0, 2.0, 3.0])
print((x + bias).shape)                  # torch.Size([4, 3])

# Indexing works like NumPy
first_row = x[0]
first_col = x[:, 0]
positives = x[x > 0]                     # boolean mask
```

> **Difference:** **`view` vs `reshape`.** `view` returns a new view of the same memory and fails if the tensor is not stored contiguously (for example after `.T` or `permute`). `reshape` returns a view when it can and copies when it must, so it always works. Use `reshape` unless you specifically need to guarantee no copy.

> **Difference:** **`*` vs `@`.** `a * b` multiplies element by element and needs matching (or broadcastable) shapes. `a @ b` is matrix multiplication: the inner dimensions must match, `(4,3) @ (3,2)` gives `(4,2)`. Mixing them up is a very common source of wrong results that still run.

### NumPy and Python interop

```python
import numpy as np
import torch

arr = np.array([1.0, 2.0, 3.0])
t = torch.from_numpy(arr)       # shares memory with arr (no copy)
back = t.numpy()                # also shares memory (CPU tensors only)

arr[0] = 100.0
print(t)                        # tensor([100., 2., 3.], dtype=torch.float64)

loss = torch.tensor(0.4321)
print(loss.item())              # 0.4321 as a plain Python float, for logging
```

> **Common mistake:** NumPy uses `float64` by default, so `torch.from_numpy` gives `float64` tensors. Your model's weights are `float32`, and mixing them raises `RuntimeError: expected scalar type Float but found Double`. Convert with `torch.from_numpy(arr).float()` or create the array with `dtype=np.float32`.

### Devices: CPU, CUDA and MPS

A tensor lives on one **device**. All tensors in one operation must be on the same device.

```python
import torch

# Pick the best available device
if torch.cuda.is_available():
    device = torch.device("cuda")      # NVIDIA GPU
elif torch.backends.mps.is_available():
    device = torch.device("mps")       # Apple Silicon GPU
else:
    device = torch.device("cpu")

x = torch.randn(1000, 1000, device=device)   # create directly on the device
y = torch.randn(1000, 1000).to(device)       # or move an existing tensor
z = x @ y                                    # runs on the GPU if available
result = z.cpu().numpy()                     # move back to CPU before NumPy
```

> **Common mistake:** `RuntimeError: Expected all tensors to be on the same device`. You moved the model to the GPU but not the batch, or the reverse. Move both: `model.to(device)` once, and `x, y = x.to(device), y.to(device)` for every batch.

> **In one line:** A tensor is a NumPy-like multi-dimensional array that can run on a GPU and track gradients; most PyTorch bugs are wrong shapes, wrong dtypes or wrong devices.

> **Looking ahead:** For years "a GPU" for deep learning meant an NVIDIA card with CUDA. PyTorch now also runs on Apple's MPS, on AMD GPUs through ROCm, and on a growing list of other chips, and cloud providers are building their own AI accelerators. Expect this variety to grow, and expect more of your code to run on hardware you did not test on first. Code that hard-codes `"cuda"` everywhere will break on those machines. What to learn now: write device-agnostic code that picks a device once, moves the model and every batch with `.to(device)`, and checks dtypes, so the same script runs anywhere.

## 38.11 Autograd: automatic gradients

**Autograd** is PyTorch's engine for automatic differentiation. When a tensor has `requires_grad=True`, PyTorch records every operation performed on it in a **computational graph**. Calling `.backward()` on the final result walks that graph backwards and fills in `.grad` for every tensor that needs it. This is the backpropagation from section 38.6, done for you.

```python
import torch

# The same single-neuron example as section 38.6
x = torch.tensor(2.0)
y = torch.tensor(1.0)
w = torch.tensor(0.5, requires_grad=True)    # track gradients for w
b = torch.tensor(0.0, requires_grad=True)    # and for b

z = w * x + b                                # forward pass is recorded
p = torch.sigmoid(z)
loss = -(y * torch.log(p) + (1 - y) * torch.log(1 - p))

loss.backward()                              # backward pass: compute gradients

print(loss.item())        # 0.3133
print(w.grad)             # tensor(-0.5379)   same as our hand calculation
print(b.grad)             # tensor(-0.2689)
```

```text
   w ─┐
      ├─► (mul) ─► (add) ─► sigmoid ─► log ... ─► loss
   x ─┘            ▲
              b ───┘
   loss.backward() walks these arrows in reverse and stores
   ∂loss/∂w in w.grad and ∂loss/∂b in b.grad
```

### Gradients accumulate

PyTorch **adds** new gradients to `.grad` instead of replacing them. This is useful for gradient accumulation, but it means you must clear gradients before every training step.

```python
import torch

w = torch.tensor(1.0, requires_grad=True)
for _ in range(3):
    loss = (w * 3) ** 2
    loss.backward()
    print(w.grad)          # 18, then 36, then 54: it keeps adding!

w.grad = None              # reset (optimizer.zero_grad() does this for every parameter)
```

> **Common mistake:** Forgetting `optimizer.zero_grad()` in the training loop. Gradients from every previous batch pile up, the steps become huge, and the loss jumps around or explodes. Put `optimizer.zero_grad()` at the start of every step.

### Turning gradient tracking off

During evaluation and inference you do not need gradients. Recording the graph wastes memory and time.

```python
import torch

model = torch.nn.Linear(10, 2)
x = torch.randn(5, 10)

with torch.no_grad():               # no graph is recorded inside this block
    out = model(x)
print(out.requires_grad)            # False

with torch.inference_mode():        # stricter and slightly faster; use for serving
    out = model(x)

frozen = out.detach()               # a copy of the values cut off from the graph
```

> **Difference:** **`torch.no_grad()` vs `model.eval()`.** `no_grad()` stops autograd from recording operations, which saves memory and time. `model.eval()` switches layers such as dropout and batch norm into evaluation behaviour. They do different jobs, and for evaluation or inference you need **both**.

> **Difference:** **`no_grad()` vs `inference_mode()` vs `detach()`.** `no_grad()` turns off graph recording inside a block. `inference_mode()` does the same with extra optimisations, but tensors created inside it can never be used in autograd later; use it for pure serving. `detach()` works on one tensor: it returns the same values without any connection to the graph, for example to log a value or to stop gradients flowing into part of a model.

> **In one line:** Autograd records the operations of the forward pass and, when you call `.backward()`, computes the gradient of the loss with respect to every tensor that has `requires_grad=True`.

## 38.12 Building models with `nn.Module`

### Layers are objects with parameters

`torch.nn` contains ready-made layers. Each layer is an object that owns its weights as **parameters** (tensors with `requires_grad=True`) and knows how to run its forward pass.

```python
import torch
import torch.nn as nn

layer = nn.Linear(in_features=3, out_features=4)   # 3 inputs -> 4 neurons
print(layer.weight.shape)     # torch.Size([4, 3])  (stored as out x in)
print(layer.bias.shape)       # torch.Size([4])

x = torch.randn(32, 3)        # batch of 32
print(layer(x).shape)         # torch.Size([32, 4]): calling the layer runs forward
```

### `nn.Sequential` for simple stacks

When data flows straight through one layer after another, `nn.Sequential` is enough:

```python
import torch.nn as nn

model = nn.Sequential(
    nn.Linear(3, 16),     # input -> hidden 1
    nn.ReLU(),
    nn.Linear(16, 16),    # hidden 1 -> hidden 2
    nn.ReLU(),
    nn.Linear(16, 1),     # hidden 2 -> one logit
)
print(model)
print(sum(p.numel() for p in model.parameters()))   # 64 + 272 + 17 = 353 parameters
```

### Subclassing `nn.Module` for real models

For anything more complex, write a class that inherits from `nn.Module`. You create the layers in `__init__` and describe how data flows through them in `forward`.

```python
import torch
import torch.nn as nn

class ScamMLP(nn.Module):
    """Takes a vector of message features and returns one scam logit."""

    def __init__(self, n_features: int, hidden: int = 64, dropout: float = 0.2):
        super().__init__()                  # always call this first
        self.fc1 = nn.Linear(n_features, hidden)
        self.fc2 = nn.Linear(hidden, hidden)
        self.out = nn.Linear(hidden, 1)
        self.act = nn.ReLU()
        self.drop = nn.Dropout(dropout)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.drop(self.act(self.fc1(x)))    # (B, n_features) -> (B, hidden)
        x = self.drop(self.act(self.fc2(x)))    # (B, hidden) -> (B, hidden)
        return self.out(x)                      # (B, 1) logits

model = ScamMLP(n_features=20)
logits = model(torch.randn(8, 20))     # call the model, not model.forward(...)
print(logits.shape)                    # torch.Size([8, 1])

# Inspect what PyTorch registered
for name, p in model.named_parameters():
    print(name, tuple(p.shape))        # fc1.weight (64, 20), fc1.bias (64,), ...
```

Assigning a layer to `self.something` inside `__init__` **registers** it. PyTorch then finds its parameters for `model.parameters()`, moves them with `model.to(device)`, saves them in `state_dict()`, and switches them with `model.train()` and `model.eval()`.

> **Common mistake:** Storing layers in a plain Python list, for example `self.layers = [nn.Linear(64, 64) for _ in range(3)]`. PyTorch does not see layers inside ordinary lists, so their weights are not trained, not moved to the GPU and not saved. Use `nn.ModuleList([...])` (or `nn.ModuleDict`) instead.

> **Common mistake:** Calling `model.forward(x)` directly. It works, but it skips PyTorch's hooks, which some tools and libraries rely on. Always call `model(x)`.

> **Difference:** **`nn.Sequential` vs a custom `nn.Module`.** `nn.Sequential` is a quick container for a straight chain of layers and needs no class. A custom `nn.Module` lets you write any logic in `forward`: skip connections, several inputs, branches, loops or conditions. Most real models are custom modules that use `nn.Sequential` for their simpler parts.

> **Difference:** **`nn.ReLU()` vs `torch.relu()` (and `torch.nn.functional`).** `nn.ReLU()` is a layer object you create once and place in a model. `torch.relu(x)` or `F.relu(x)` (from `torch.nn.functional`) is a plain function you call inside `forward`. For layers without parameters (ReLU, softmax) both are fine. For layers with parameters (Linear, Conv2d) always use the `nn` class so the weights are registered.

> **In one line:** An `nn.Module` is a class that registers layers in `__init__`, defines the data flow in `forward`, and gives you parameters, device moves, saving and train/eval switches for free.

## 38.13 Feeding data: `Dataset` and `DataLoader`

### The two classes

PyTorch separates **what the data is** from **how it is served** to the model:

- A **`Dataset`** knows how many examples there are (`__len__`) and how to load example number `i` (`__getitem__`). It returns one example at a time, for example `(features, label)`.
- A **`DataLoader`** wraps a dataset and serves it in **batches**, optionally **shuffled**, optionally using several **worker processes** to load data in parallel while the GPU trains.

```text
  files / database / CSV
          │
          ▼
  ┌──────────────────┐   dataset[i] -> (x_i, y_i)   one example
  │     Dataset      │
  └──────────────────┘
          │
          ▼
  ┌──────────────────┐   shuffle, group into batches, stack tensors,
  │    DataLoader    │   load in parallel worker processes
  └──────────────────┘
          │
          ▼
   for x, y in loader:   x: (batch, ...)  y: (batch,)   -> model
```

### A custom Dataset from a CSV

Suppose the ScamShield team exported labelled messages with a few numeric features to `messages.csv`:

```text
has_link,num_digits,length,urgent_words,mentions_bank,label
1,11,142,2,1,1
0,0,38,0,0,0
1,4,96,1,0,1
```

```python
import pandas as pd
import torch
from torch.utils.data import Dataset, DataLoader

class MessageFeatures(Dataset):
    def __init__(self, csv_path: str):
        df = pd.read_csv(csv_path)
        features = df.drop(columns=["label"]).to_numpy(dtype="float32")
        self.x = torch.from_numpy(features)                         # (N, 5) float32
        self.y = torch.tensor(df["label"].to_numpy(), dtype=torch.float32)  # (N,)

    def __len__(self) -> int:
        return len(self.y)

    def __getitem__(self, i: int):
        return self.x[i], self.y[i]        # one example: features and label

dataset = MessageFeatures("messages.csv")
loader = DataLoader(dataset, batch_size=64, shuffle=True)

x_batch, y_batch = next(iter(loader))      # look at one batch
print(x_batch.shape, y_batch.shape)        # torch.Size([64, 5]) torch.Size([64])
```

> **Note:** For small tabular data you can skip the custom class and use `TensorDataset(x_tensor, y_tensor)` from `torch.utils.data`, which does exactly the same thing.

### Splitting into train, validation and test

```python
import torch
from torch.utils.data import random_split, DataLoader

train_set, val_set, test_set = random_split(
    dataset,
    [0.8, 0.1, 0.1],                                # fractions (or exact counts)
    generator=torch.Generator().manual_seed(42),    # same split every run
)

train_loader = DataLoader(train_set, batch_size=64, shuffle=True)   # shuffle training only
val_loader = DataLoader(val_set, batch_size=256)                    # order does not matter
test_loader = DataLoader(test_set, batch_size=256)
```

### Important `DataLoader` options

| Option | Meaning | Typical value |
|---|---|---|
| `batch_size` | Examples per batch | 32 to 256 |
| `shuffle` | Shuffle the order every epoch | `True` for training, `False` for evaluation |
| `num_workers` | Background processes that load data | 0 (simple, debugging) to 4–8 (image training) |
| `pin_memory` | Page-locked CPU memory for faster copies to a CUDA GPU | `True` when training on CUDA |
| `drop_last` | Drop a final smaller batch | `True` if batch norm misbehaves on a tiny last batch |
| `collate_fn` | Custom function to combine examples into a batch | Needed for variable-length text (section 38.23) |

> **Common mistake:** Using `shuffle=False` for the training loader when the data file is sorted (all scams first, then all safe messages). Every batch then contains one class only, and the model swings between "always scam" and "always safe". Shuffle training data every epoch.

> **Warning:** With `num_workers > 0` on Windows and macOS, the script must protect its main code with `if __name__ == "__main__":`. Otherwise each worker process re-runs your script from the top and may start training again or crash.

> **Difference:** **`Dataset` vs `DataLoader`.** A `Dataset` answers "what is example number i?". A `DataLoader` answers "give me the next batch", handling shuffling, batching and parallel loading. You write the `Dataset`; you usually just configure the `DataLoader`.

> **In one line:** A `Dataset` returns single examples by index, and a `DataLoader` turns it into shuffled, batched, parallel-loaded tensors ready for the model.

## 38.14 The training loop, evaluation, saving and GPUs

### The five lines at the heart of every training loop

Every PyTorch training step, from a tiny MLP to an LLM fine-tune, has the same five lines:

```python
optimizer.zero_grad()           # 1. clear old gradients
logits = model(x)               # 2. forward pass
loss = loss_fn(logits, y)       # 3. compute the loss
loss.backward()                 # 4. backward pass: fill .grad for every parameter
optimizer.step()                # 5. update the weights using .grad
```

```text
        ┌──────────────────────────────────────────────────────┐
        │                for each epoch                        │
        │   model.train()                                      │
        │   ┌──────────────────────────────────────────────┐   │
        │   │ for x, y in train_loader:                    │   │
        │   │    move x, y to device                       │   │
        │   │    zero_grad -> forward -> loss              │   │
        │   │    -> backward -> step                       │   │
        │   └──────────────────────────────────────────────┘   │
        │   model.eval() + torch.no_grad()                     │
        │   measure loss and metrics on val_loader             │
        │   scheduler.step(), save best checkpoint, log        │
        └──────────────────────────────────────────────────────┘
```

> **Remember:** zero_grad, forward, loss, backward, step. If any one is missing or in the wrong order, training silently fails.

### Evaluation

Evaluation runs the model on data it has not trained on and computes metrics. Two switches are required: `model.eval()` for dropout and batch norm, and `torch.no_grad()` to skip gradient recording.

```python
import torch

@torch.no_grad()                    # decorator form of "with torch.no_grad():"
def evaluate(model, loader, loss_fn, device):
    model.eval()
    total_loss, correct, n = 0.0, 0, 0
    for x, y in loader:
        x, y = x.to(device), y.to(device)
        logits = model(x)
        total_loss += loss_fn(logits, y).item() * x.size(0)   # undo the batch mean
        correct += (logits.argmax(dim=1) == y).sum().item()
        n += x.size(0)
    return total_loss / n, correct / n
```

### Saving and loading

A model's learned values live in its **state dict**: an ordered dictionary from parameter names (`fc1.weight`) to tensors. Save the state dict, not the whole model object.

```python
import torch

# Save only the weights (the recommended way)
torch.save(model.state_dict(), "model.pt")

# Load: build the same architecture first, then load the weights into it
model = ScamMLP(n_features=20)
state = torch.load("model.pt", map_location="cpu", weights_only=True)
model.load_state_dict(state)
model.eval()

# A full checkpoint so you can resume training later
torch.save({
    "epoch": epoch,
    "model": model.state_dict(),
    "optimizer": optimizer.state_dict(),     # Adam's running averages
    "scheduler": scheduler.state_dict(),
    "best_val_loss": best_val,
}, "checkpoint.pt")

ckpt = torch.load("checkpoint.pt", map_location="cpu", weights_only=True)
model.load_state_dict(ckpt["model"])
optimizer.load_state_dict(ckpt["optimizer"])
```

> **Warning:** `torch.load` uses Python's `pickle` format, and unpickling a malicious file can run arbitrary code on your machine. Recent PyTorch versions default to `weights_only=True`, which only loads tensors and basic types; keep it that way and never set `weights_only=False` for files from the internet. For sharing models, prefer the **safetensors** format (used by Hugging Face), which stores only tensors and cannot execute code.

> **Difference:** **saving the `state_dict` vs saving the whole model.** `torch.save(model.state_dict())` stores just names and tensors; to load it you need the class code, which keeps files small and portable. `torch.save(model)` pickles the whole object including references to your class and file paths, so it breaks when you rename or move code and needs unsafe loading. Always save state dicts.

> **Difference:** **`.pt` checkpoint vs exported model.** A `.pt` state dict needs Python and your model class to run. An **exported** model (ONNX, TorchScript or `torch.export`) contains the computation graph too, so it can run in other runtimes such as ONNX Runtime in a NestJS server, a mobile app or a browser. Use checkpoints for training and exports for deployment outside Python.

### Training on a GPU

Three changes make the loop run on a GPU: pick a device, move the model once, and move every batch.

```python
device = "cuda" if torch.cuda.is_available() else "cpu"
model = model.to(device)                       # once, before creating the optimizer
for x, y in train_loader:
    x, y = x.to(device, non_blocking=True), y.to(device, non_blocking=True)
    ...
```

```bash
nvidia-smi                     # GPU name, memory used, utilisation, running processes
watch -n 1 nvidia-smi          # refresh every second while training
```

> **Tip:** If `nvidia-smi` shows GPU utilisation far below 100% while training, the GPU is waiting for data. Increase `num_workers`, set `pin_memory=True`, and make sure you are not doing slow work (such as decoding images with pure Python) inside `__getitem__`.

> **In one line:** Every training step is zero_grad, forward, loss, backward, step; evaluate with `model.eval()` and `torch.no_grad()`, save `state_dict`s, and move both the model and every batch to the same device.

> **Looking ahead:** PyTorch 2 added `torch.compile`, which turns a normal eager model into faster compiled code with one line, without giving up the "just Python" style. Expect compiling to become a routine step before long training runs and in serving, much as building a release version is routine for a mobile app. Compilers work best on models with steady shapes and simple control flow, and they make some errors harder to read. What to learn now: get your training loop correct in plain eager mode first, keep tensor shapes predictable, and only then try `torch.compile` and measure the speed-up yourself.

## 38.15 Building an MLP end to end

Now we put everything together and train an MLP on **FashionMNIST**: 70,000 greyscale 28 × 28 images of clothing in 10 classes (T-shirt, trouser, pullover, dress, coat, sandal, shirt, sneaker, bag, ankle boot). It is small enough to train on a laptop CPU in a few minutes and harder than the classic handwritten-digit MNIST.

### Project structure

```text
fashion-mlp/
├── .venv/               virtual environment (not committed)
├── data/                downloaded data set (not committed)
├── train_mlp.py         the full training script below
├── mlp_best.pt          best weights, written during training (not committed)
├── requirements.txt     torch, torchvision
└── .gitignore           .venv/, data/, *.pt
```

### The complete script

```python
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, random_split
from torchvision import datasets
from torchvision.transforms import v2

torch.manual_seed(42)

# ---------- 1. Device ----------
device = (
    "cuda" if torch.cuda.is_available()
    else "mps" if torch.backends.mps.is_available()
    else "cpu"
)
print("Using", device)

# ---------- 2. Data ----------
transform = v2.Compose([
    v2.ToImage(),                           # PIL image -> tensor of shape (1, 28, 28)
    v2.ToDtype(torch.float32, scale=True),  # uint8 0..255 -> float 0..1
    v2.Normalize([0.2860], [0.3530]),       # FashionMNIST mean and std
])

full_train = datasets.FashionMNIST("data", train=True, download=True, transform=transform)
test_set = datasets.FashionMNIST("data", train=False, download=True, transform=transform)

train_set, val_set = random_split(
    full_train, [55_000, 5_000], generator=torch.Generator().manual_seed(42)
)

train_loader = DataLoader(train_set, batch_size=128, shuffle=True, num_workers=2)
val_loader = DataLoader(val_set, batch_size=512)
test_loader = DataLoader(test_set, batch_size=512)

# ---------- 3. Model ----------
class MLP(nn.Module):
    def __init__(self, n_classes: int = 10):
        super().__init__()
        self.net = nn.Sequential(
            nn.Flatten(),                  # (B, 1, 28, 28) -> (B, 784)
            nn.Linear(28 * 28, 256),
            nn.BatchNorm1d(256),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(256, 128),
            nn.BatchNorm1d(128),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(128, n_classes),     # logits, no softmax
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x)

model = MLP().to(device)
loss_fn = nn.CrossEntropyLoss()
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-2)
EPOCHS = 10
scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=EPOCHS)

# ---------- 4. One epoch of training ----------
def train_one_epoch() -> float:
    model.train()
    total_loss, n = 0.0, 0
    for x, y in train_loader:
        x, y = x.to(device), y.to(device)
        optimizer.zero_grad()
        loss = loss_fn(model(x), y)
        loss.backward()
        optimizer.step()
        total_loss += loss.item() * x.size(0)
        n += x.size(0)
    return total_loss / n

# ---------- 5. Evaluation ----------
@torch.no_grad()
def evaluate(loader) -> tuple[float, float]:
    model.eval()
    total_loss, correct, n = 0.0, 0, 0
    for x, y in loader:
        x, y = x.to(device), y.to(device)
        logits = model(x)
        total_loss += loss_fn(logits, y).item() * x.size(0)
        correct += (logits.argmax(dim=1) == y).sum().item()
        n += x.size(0)
    return total_loss / n, correct / n

# ---------- 6. Training with early stopping on validation loss ----------
best_val, patience, bad_epochs = float("inf"), 3, 0
for epoch in range(1, EPOCHS + 1):
    train_loss = train_one_epoch()
    val_loss, val_acc = evaluate(val_loader)
    scheduler.step()
    print(f"epoch {epoch:2d} | train {train_loss:.4f} | val {val_loss:.4f} | acc {val_acc:.3f}")

    if val_loss < best_val:
        best_val, bad_epochs = val_loss, 0
        torch.save(model.state_dict(), "mlp_best.pt")
    else:
        bad_epochs += 1
        if bad_epochs >= patience:
            print("Early stopping")
            break

# ---------- 7. Final test with the best weights ----------
model.load_state_dict(torch.load("mlp_best.pt", map_location=device, weights_only=True))
test_loss, test_acc = evaluate(test_loader)
print(f"test accuracy: {test_acc:.3f}")
```

```bash
uv pip install torch torchvision
python train_mlp.py
```

A model like this usually reaches somewhere around 88 to 90% test accuracy on FashionMNIST. Your exact numbers will differ slightly by hardware and library version.

### Reading the training log

```text
epoch  1 | train 0.5101 | val 0.3901 | acc 0.858     <- illustrative values
epoch  5 | train 0.3010 | val 0.3204 | acc 0.884
epoch 10 | train 0.2203 | val 0.3051 | acc 0.893
```

| Pattern | Meaning | Action |
|---|---|---|
| Train and val loss both falling | Still learning | Train longer |
| Train falling, val rising | **Overfitting** | More dropout, weight decay, augmentation, early stopping |
| Both high and flat | **Underfitting** | Bigger model, train longer, higher learning rate, check data |
| Val much better than train early on | Normal with dropout (it is off during evaluation) | Nothing |

> **Difference:** **training loss vs validation loss.** Training loss is measured on data the model is learning from, with dropout active, so it measures how well it fits. Validation loss is measured on held-out data in evaluation mode, so it estimates how well the model will do on new data. Decisions such as early stopping and hyperparameter choices must use validation data, and the test set is used only once at the very end (Chapter 37).

> **Note:** This MLP flattens each image into 784 separate numbers, so it has no idea that pixel 100 is next to pixel 101. A convolutional network keeps the 2D layout and does noticeably better on images. That is the next section.

> **In one line:** An end-to-end PyTorch project is data with transforms and loaders, a model, a loss, an optimiser with a schedule, a train loop, a validation loop with early stopping, and a final test with the best checkpoint.

## 38.16 Convolutional neural networks

> **The problem it solved:** An MLP treats an image as a flat list of numbers. A small 224 × 224 colour image has 150,528 numbers, so a first layer with 1,000 neurons already needs about 150 million weights. Worse, the MLP has to learn "a cat ear" separately for every position in the image, because moving the ear one pixel to the right changes which inputs are active. Inspired by studies of the visual cortex, Kunihiko Fukushima proposed the Neocognitron in 1980, and Yann LeCun and colleagues trained convolutional networks with backpropagation at Bell Labs from the late 1980s; their LeNet models read handwritten digits on bank cheques in the 1990s. In 2012 AlexNet showed that a much deeper CNN trained on GPUs could beat every other approach on ImageNet, and CNNs dominated computer vision for most of the following decade.

### The idea: a small filter that slides over the image

A **convolution** takes a small grid of weights called a **kernel** or **filter** (often 3 × 3) and slides it across the image. At each position it multiplies the kernel by the patch of pixels underneath and adds the results into one number. The grid of all these numbers is a **feature map**: it shows where in the image the filter's pattern appears.

```text
   image (5x5)              kernel (3x3)         feature map (3x3)
 ┌───┬───┬───┬───┬───┐
 │ 0 │ 0 │ 0 │ 9 │ 9 │      ┌────┬───┬───┐       ┌────┬────┬────┐
 ├───┼───┼───┼───┼───┤      │ -1 │ 0 │ 1 │       │  0 │ 27 │ 27 │
 │ 0 │ 0 │ 0 │ 9 │ 9 │      ├────┼───┼───┤       ├────┼────┼────┤
 ├───┼───┼───┼───┼───┤  *   │ -1 │ 0 │ 1 │   =   │  0 │ 27 │ 27 │
 │ 0 │ 0 │ 0 │ 9 │ 9 │      ├────┼───┼───┤       ├────┼────┼────┤
 ├───┼───┼───┼───┼───┤      │ -1 │ 0 │ 1 │       │  0 │ 27 │ 27 │
 │ 0 │ 0 │ 0 │ 9 │ 9 │      └────┴───┴───┘       └────┴────┴────┘
 ├───┼───┼───┼───┼───┤     vertical edge          big values where
 │ 0 │ 0 │ 0 │ 9 │ 9 │       detector             dark meets bright
 └───┴───┴───┴───┴───┘
```

The same convolution in NumPy:

```python
import numpy as np

image = np.array([            # a 5x5 greyscale image: dark left, bright right
    [0, 0, 0, 9, 9],
    [0, 0, 0, 9, 9],
    [0, 0, 0, 9, 9],
    [0, 0, 0, 9, 9],
    [0, 0, 0, 9, 9],
], dtype=float)

kernel = np.array([           # a vertical edge detector
    [-1, 0, 1],
    [-1, 0, 1],
    [-1, 0, 1],
], dtype=float)

out = np.zeros((3, 3))        # (5 - 3 + 1) x (5 - 3 + 1)
for i in range(3):
    for j in range(3):
        patch = image[i:i + 3, j:j + 3]       # the 3x3 window under the kernel
        out[i, j] = np.sum(patch * kernel)    # multiply and add

print(out)
# [[ 0. 27. 27.]
#  [ 0. 27. 27.]
#  [ 0. 27. 27.]]
```

In a CNN, nobody writes the kernel values. They are weights, learned by backpropagation like any other. A layer learns many kernels at once (32, 64, 128...), each producing its own feature map, and these maps are stacked as **channels**.

> **Analogy:** A convolution is a person moving a small stencil over a large poster, ticking every place where the stencil's pattern matches. One stencil finds vertical edges, another finds circles, another finds red patches. The next layer moves stencils over those tick-maps and finds combinations, such as "a circle above a vertical edge".

### Why convolution works so well for images

- **Weight sharing.** The same 3 × 3 kernel is used at every position, so a layer has only `3 × 3 × in_channels × out_channels` weights, no matter how big the image is.
- **Local patterns.** Each output depends only on a small neighbourhood, which matches how images work: nearby pixels belong together.
- **Translation equivariance.** If the cat moves 10 pixels right, its feature map moves 10 pixels right too. The pattern is detected wherever it appears.
- **A hierarchy of features.** Stacking layers makes each neuron "see" a larger part of the image (its **receptive field**), so features build from edges to textures to parts to objects.

### Stride, padding and output size

| Setting | Meaning | Effect |
|---|---|---|
| `kernel_size` | Size of the filter, e.g. 3 means 3 × 3 | Bigger sees more at once, costs more |
| `stride` | How many pixels the filter moves each step | Stride 2 halves the width and height |
| `padding` | Zeros added around the border | `padding=1` with a 3 × 3 kernel keeps the size the same |
| `in_channels` / `out_channels` | Feature maps in / out (3 for RGB input) | More out-channels = more patterns learned |

```text
output size = (input + 2*padding - kernel) / stride + 1

32x32 input, kernel 3, padding 0, stride 1  -> 30x30
32x32 input, kernel 3, padding 1, stride 1  -> 32x32   ("same" size)
32x32 input, kernel 3, padding 1, stride 2  -> 16x16
```

```python
import torch
import torch.nn as nn

x = torch.randn(1, 3, 32, 32)                       # (batch, channels, height, width)

conv = nn.Conv2d(in_channels=3, out_channels=16, kernel_size=3, padding=1)
print(conv(x).shape)          # torch.Size([1, 16, 32, 32])
print(conv.weight.shape)      # torch.Size([16, 3, 3, 3]): 16 kernels, each 3x3 over 3 channels

print(nn.Conv2d(3, 16, 3)(x).shape)                      # [1, 16, 30, 30]
print(nn.Conv2d(3, 16, 3, stride=2, padding=1)(x).shape) # [1, 16, 16, 16]
```

### Pooling

A **pooling** layer shrinks a feature map by summarising small windows. **Max pooling** keeps the largest value in each window (usually 2 × 2, halving width and height). It keeps the strongest signal ("there is an edge somewhere here"), reduces computation and makes the network a little less sensitive to small shifts. **Average pooling** keeps the mean. **Global average pooling** averages each whole feature map into one number, which is how most modern CNNs turn their final maps into a vector for the classifier.

```text
 max pooling 2x2, stride 2
 ┌───┬───┬───┬───┐
 │ 1 │ 3 │ 2 │ 1 │          ┌───┬───┐
 ├───┼───┼───┼───┤          │ 6 │ 4 │
 │ 6 │ 2 │ 4 │ 0 │   ──►    ├───┼───┤
 ├───┼───┼───┼───┤          │ 7 │ 9 │
 │ 7 │ 1 │ 9 │ 8 │          └───┴───┘
 ├───┼───┼───┼───┤
 │ 0 │ 5 │ 3 │ 2 │
 └───┴───┴───┴───┘
```

### A CNN for FashionMNIST

A typical CNN repeats a block of **convolution → batch norm → ReLU → pooling**, then flattens and finishes with linear layers.

```text
 input (B, 1, 28, 28)
   │  Conv 3x3, 32 filters, pad 1 -> BN -> ReLU    (B, 32, 28, 28)
   │  MaxPool 2x2                                  (B, 32, 14, 14)
   │  Conv 3x3, 64 filters, pad 1 -> BN -> ReLU    (B, 64, 14, 14)
   │  MaxPool 2x2                                  (B, 64, 7, 7)
   │  Flatten                                      (B, 3136)
   │  Dropout -> Linear 3136->128 -> ReLU          (B, 128)
   ▼  Linear 128->10                               (B, 10) logits
```

```python
import torch
import torch.nn as nn

class SmallCNN(nn.Module):
    def __init__(self, n_classes: int = 10):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, padding=1),   # (B, 32, 28, 28)
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.MaxPool2d(2),                              # (B, 32, 14, 14)
            nn.Conv2d(32, 64, kernel_size=3, padding=1),  # (B, 64, 14, 14)
            nn.BatchNorm2d(64),
            nn.ReLU(),
            nn.MaxPool2d(2),                              # (B, 64, 7, 7)
        )
        self.classifier = nn.Sequential(
            nn.Flatten(),                                 # (B, 3136)
            nn.Dropout(0.3),
            nn.Linear(64 * 7 * 7, 128),
            nn.ReLU(),
            nn.Linear(128, n_classes),                    # (B, 10) logits
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.classifier(self.features(x))

model = SmallCNN()
print(model(torch.randn(8, 1, 28, 28)).shape)    # torch.Size([8, 10])
```

To train it, replace `model = MLP().to(device)` with `model = SmallCNN().to(device)` in the script from section 38.15. Nothing else changes. A small CNN like this usually beats the MLP on FashionMNIST by a few percentage points, because it understands that neighbouring pixels belong together.

> **Common mistake:** Getting the input size of the first `Linear` layer wrong after the convolutions (`mat1 and mat2 shapes cannot be multiplied`). Either work it out with the output-size formula, print `self.features(torch.randn(1, 1, 28, 28)).shape` once, or use `nn.LazyLinear(128)`, which infers its input size on the first forward pass.

### Data augmentation for images

**Data augmentation** creates slightly different versions of each training image every epoch, so the model sees more variety and overfits less. Apply it to the training set only.

```python
import torch
from torchvision.transforms import v2

train_transform = v2.Compose([
    v2.ToImage(),
    v2.RandomResizedCrop(224, scale=(0.8, 1.0)),   # random zoom and crop
    v2.RandomHorizontalFlip(),                     # mirror half the images
    v2.ColorJitter(brightness=0.2, contrast=0.2),  # small lighting changes
    v2.ToDtype(torch.float32, scale=True),
    v2.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),  # ImageNet stats
])

eval_transform = v2.Compose([                      # no randomness for validation/test
    v2.ToImage(),
    v2.Resize(256),
    v2.CenterCrop(224),
    v2.ToDtype(torch.float32, scale=True),
    v2.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])
```

> **Warning:** Choose augmentations that keep the label true. Flipping a photo of a shoe is fine. Flipping a screenshot of an SMS mirrors the text and creates images that never happen in real life, and rotating the digit 6 makes it a 9. Think about what variations your real inputs actually have.

### Famous CNN architectures

| Architecture | Year | Key idea |
|---|---|---|
| LeNet-5 | 1998 | Conv + pool + fully connected; read handwritten digits |
| AlexNet | 2012 | Deep CNN on GPUs, ReLU, dropout; won ImageNet by a wide margin |
| VGG | 2014 | Only small 3 × 3 convolutions, stacked deeply |
| GoogLeNet / Inception | 2014 | Parallel filters of different sizes in one block |
| **ResNet** | 2015 | **Residual (skip) connections** made 100+ layer networks trainable |
| MobileNet | 2017 | Cheap "depthwise separable" convolutions for phones |
| EfficientNet | 2019 | Scales depth, width and resolution together |
| Vision Transformer (ViT) | 2020 | Splits the image into patches and uses a transformer instead of convolutions |
| ConvNeXt | 2022 | A modernised CNN that competes with vision transformers |

### Residual connections

ResNet (Kaiming He and colleagues at Microsoft Research) found that simply stacking more layers made accuracy worse, even on training data, because very deep networks were hard to optimise. The fix was the **residual connection** (or **skip connection**): each block adds its input to its output, `output = x + F(x)`. The block only has to learn the change `F(x)`, and gradients can flow straight back through the `+ x` path. Transformers use exactly the same trick in every layer.

```text
        x ─────────────────────────┐   (skip: identity)
        │                          │
        ▼                          │
   Conv -> BN -> ReLU -> Conv -> BN│
        │                          │
        ▼                          ▼
        └──────────►  (+)  ◄───────┘
                       │
                     ReLU
                       ▼
                 x + F(x)
```

```python
import torch
import torch.nn as nn

class ResidualBlock(nn.Module):
    def __init__(self, channels: int):
        super().__init__()
        self.body = nn.Sequential(
            nn.Conv2d(channels, channels, 3, padding=1, bias=False),
            nn.BatchNorm2d(channels),
            nn.ReLU(),
            nn.Conv2d(channels, channels, 3, padding=1, bias=False),
            nn.BatchNorm2d(channels),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return torch.relu(x + self.body(x))     # add the input back: the skip connection
```

> **Difference:** **convolution layer vs fully connected layer.** A fully connected layer connects every input to every output with its own weight, ignores the spatial layout and grows with the image size. A convolution layer uses a small kernel of shared weights that slides over the image, keeps the 2D layout and has the same number of weights for any image size. Use convolutions for grid-like data (images, spectrograms) and linear layers for flat feature vectors and final classification heads.

> **Difference:** **CNN vs vision transformer (ViT).** A CNN builds in the assumption that nearby pixels matter most, which makes it data-efficient and fast on small and medium data sets. A ViT cuts the image into patches and lets every patch attend to every other one, so it makes fewer assumptions and scales better with very large data and compute. In practice, for a small app you fine-tune whichever pre-trained model works best; both are available in `torchvision` and Hugging Face.

> **Real-world example:** **ScamShield AI** accepts screenshots of suspicious WhatsApp and SMS messages. A pre-trained CNN fine-tuned on a few thousand labelled screenshots (section 38.19) can quickly sort uploads into "chat screenshot", "bank page", "QR code" or "other" before the expensive OCR and LLM steps run. Uploads classified as "other" can be rejected early, which saves API cost and blocks unrelated images.

> **In one line:** A CNN slides small learned filters over an image to detect local patterns everywhere, pools to shrink the maps, and stacks layers so that simple edges combine into whole objects.

> **From the past:** In 2013 **Christian Szegedy** and colleagues at Google showed that image classifiers could be fooled by tiny, carefully chosen changes to the pixels. In 2014 **Ian Goodfellow, Jonathon Shlens and Szegedy** published a famous example: a photo of a panda, plus a layer of noise too faint for a person to notice, was classified by a strong CNN as a gibbon with high confidence. These inputs are called **adversarial examples**. They showed that a network can score very well on a test set and still rely on patterns that are nothing like human vision. The lesson for you: high test accuracy does not mean a model is safe against someone trying to trick it, and a scam detector faces exactly such people.

## 38.17 Recurrent networks, LSTMs and why transformers replaced them

### Sequences need memory

Text, speech, GPS tracks and sensor readings are **sequences**: the order matters and the length varies. "Your account is not blocked" and "Your account is blocked, not" use nearly the same words with different meanings. A model for sequences must remember what came before.

> **The problem it solved:** MLPs and CNNs take fixed-size inputs and have no memory of earlier inputs. **Recurrent neural networks (RNNs)**, developed through the 1980s (Jeffrey Elman's simple recurrent network of 1990 is a well-known form), process a sequence one step at a time and carry a **hidden state** from step to step, like a running summary. Plain RNNs forgot quickly because of vanishing gradients through time. In 1997 Sepp Hochreiter and Jürgen Schmidhuber introduced the **Long Short-Term Memory (LSTM)** network, which adds gates that decide what to keep and what to forget. LSTMs powered most speech recognition, machine translation and keyboard prediction systems in the mid-2010s, until transformers took over.

### How an RNN works

At every time step `t`, the RNN takes the current input `x_t` and the previous hidden state `h_(t-1)`, and computes a new hidden state with the **same weights** at every step:

```text
h_t = tanh(W_x · x_t + W_h · h_(t-1) + b)
```

```text
 "your"      "account"     "is"       "blocked"
   │            │            │            │
   ▼            ▼            ▼            ▼
 ┌────┐  h1   ┌────┐  h2   ┌────┐  h3   ┌────┐  h4 ──► classifier ──► scam?
 │RNN │──────►│RNN │──────►│RNN │──────►│RNN │
 └────┘       └────┘       └────┘       └────┘
 (the same cell with the same weights, "unrolled" over time)
```

Training uses **backpropagation through time (BPTT)**: unroll the loop as a deep network with one layer per time step and backpropagate through it. For a 200-word message, that is 200 layers deep, which is why gradients vanish (or explode) and plain RNNs struggle to remember the start of long sequences.

### LSTMs and GRUs

An **LSTM** cell keeps two things: the hidden state `h` and a separate **cell state** `c`, a kind of conveyor belt that carries information forward with only small, controlled changes. Three **gates** (small sigmoid layers that output values between 0 and 1) control it:

```text
               cell state c (long-term memory conveyor belt)
  c_(t-1) ──────────(× forget)──────────(+ input)──────────► c_t
                        ▲                   ▲                │
                  forget gate          input gate × new      │
                  "what to drop"       "what to add"         ▼
                                                        tanh(c_t)
                                                             │
                                                  (× output gate)
                                                             ▼
                                                     h_t  (output)
```

| Gate | Question it answers |
|---|---|
| **Forget gate** | Which parts of the old memory should I erase? |
| **Input gate** | Which parts of the new information should I store? |
| **Output gate** | Which parts of the memory should I output now? |

Because the cell state is updated by addition rather than repeated multiplication, gradients survive across many more steps. The **GRU** (Gated Recurrent Unit, Kyunghyun Cho and colleagues, 2014) is a simpler variant with two gates and no separate cell state. It often performs about as well as an LSTM with fewer parameters.

### An LSTM in PyTorch

```python
import torch
import torch.nn as nn

lstm = nn.LSTM(
    input_size=64,        # size of each step's input vector (e.g. a word embedding)
    hidden_size=128,      # size of the hidden state
    num_layers=2,         # stacked LSTMs
    batch_first=True,     # tensors are (batch, seq_len, features)
    dropout=0.2,          # dropout between the stacked layers
    bidirectional=True,   # read the sequence left-to-right and right-to-left
)

x = torch.randn(8, 50, 64)          # 8 messages, 50 steps each, 64 features per step
output, (h_n, c_n) = lstm(x)

print(output.shape)   # torch.Size([8, 50, 256]): hidden state at every step (128 x 2 directions)
print(h_n.shape)      # torch.Size([4, 8, 128]): final hidden state per layer and direction
print(c_n.shape)      # torch.Size([4, 8, 128]): final cell state
```

> **Common mistake:** Forgetting `batch_first=True`. By default, PyTorch RNN layers expect `(seq_len, batch, features)`. If you pass `(batch, seq_len, features)` without the flag, there is no error when the sizes happen to fit; the model silently treats your batch as time steps and your time steps as the batch.

### Why transformers replaced RNNs

RNNs have two structural problems:

1. **They are sequential.** Step 50 cannot be computed until step 49 is finished. GPUs are built to do thousands of operations in parallel, so RNNs use them poorly and train slowly on large data.
2. **Long-range memory is still hard.** Even with LSTM gates, information from the start of a long document must pass through every step to reach the end, and it fades.

In 2014 Dzmitry Bahdanau, Kyunghyun Cho and Yoshua Bengio added **attention** to RNN translation models: at each output step, the model could look back directly at every input word and choose which ones mattered. In 2017, the paper "Attention Is All You Need" by Ashish Vaswani and colleagues at Google removed the recurrence entirely. The **transformer** uses self-attention, so every token looks at every other token in one parallel operation.

```text
 RNN: information travels step by step      Transformer: every token sees
                                            every other token directly
 w1 ─► w2 ─► w3 ─► ... ─► w200              w1 ◄──────────────────► w200
 (200 sequential steps; w1 fades)            ▲ ▲   ▲   ▲   ▲   ▲   ▲
                                             all pairs at once, in parallel
```

| | RNN / LSTM | Transformer |
|---|---|---|
| Processing | One step at a time | All positions in parallel |
| GPU training speed | Slow on long sequences | Fast |
| Long-range dependencies | Fade over distance | Any two positions are one step apart |
| Memory cost for long input | Constant per step | Grows with the square of the sequence length (attention) |
| Inference | Fixed-size state, cheap per step | Needs a growing KV cache (Chapter 39) |
| Where you meet it today | Small on-device models, some time-series work | LLMs, BERT, vision transformers, speech models |

> **Difference:** **RNN vs LSTM vs GRU.** A plain RNN has one hidden state and no gates, so it forgets long-range information. An LSTM adds a cell state and three gates, which lets it remember over hundreds of steps. A GRU merges these into two gates and no separate cell state, so it is smaller and faster with similar accuracy. All three process tokens one at a time.

> **Note:** RNNs are not dead. Newer "state space" models (such as the Mamba family) and some recurrent designs revisit the idea of a fixed-size running state to avoid attention's quadratic cost on very long inputs. Chapter 39 covers the transformer in full detail.

> **Real-world example:** In **NOX**, each device sends a stream of GPS points and status readings over Socket.IO. A small LSTM or GRU over the last few hundred readings could flag unusual movement patterns (for example a device moving at night along a route it never uses) as an extra alert signal. For a sequence that short and a model that must run cheaply on the server for thousands of devices, a small recurrent model is still a reasonable choice, though you would compare it against simple rules and gradient boosting first.

> **In one line:** RNNs and LSTMs read a sequence one step at a time with a running memory, and transformers replaced them because attention connects every position directly and trains in parallel on GPUs.

> **From the past:** In September 2016 **Google** described its **Google Neural Machine Translation** system (GNMT) and switched Google Translate from its older phrase-based system to it, starting with Chinese to English and adding many more languages later that year. GNMT was a deep stack of LSTMs with the attention idea described above. The older system translated in separate pieces using many hand-built parts, while GNMT was one network trained end to end, and its translations were clearly more fluent. Within a few years, transformers replaced the LSTMs too. The lesson for you: one learned model can replace a long pipeline of hand-built parts, and even a breakthrough architecture can be overtaken quickly, so learn the ideas, not only the current model.

## 38.18 Embeddings

### From IDs to meaningful vectors

Neural networks need numbers, but words, users, products and blood groups are categories. A first idea is **one-hot encoding**: a vector of zeros with a single 1 at the category's index. With a 50,000-word vocabulary, every word becomes a 50,000-long vector that is almost all zeros, and every word is equally distant from every other: "bank" is as far from "account" as from "banana".

An **embedding** is a short, dense vector of learned numbers (say 64 or 768 values) that represents an item. Embeddings are learned so that similar items get similar vectors.

```text
 one-hot (50,000 dims)               embedding (4 dims, learned)
 bank    [0 0 1 0 0 ... 0]           bank     [ 0.81, -0.20,  0.44,  0.10]
 account [0 0 0 0 1 ... 0]           account  [ 0.77, -0.15,  0.52,  0.05]
 banana  [0 1 0 0 0 ... 0]           banana   [-0.30,  0.90, -0.10,  0.62]
 all equally far apart               bank and account are close
```

### `nn.Embedding` is a lookup table

In PyTorch, `nn.Embedding(num_embeddings, embedding_dim)` is a matrix with one row per item. Passing in an integer ID returns that row. The rows are ordinary weights, trained by backpropagation along with the rest of the model.

```python
import torch
import torch.nn as nn

vocab_size, dim = 10_000, 64
emb = nn.Embedding(vocab_size, dim, padding_idx=0)   # row 0 is reserved for padding

token_ids = torch.tensor([[5, 42, 0]])     # (batch=1, seq_len=3); 0 = padding
vectors = emb(token_ids)
print(vectors.shape)                       # torch.Size([1, 3, 64])
print(emb.weight.shape)                    # torch.Size([10000, 64]): the whole table
```

> **Analogy:** An embedding table is a city map where every word has a home address. At first the addresses are random. During training, words that appear in similar contexts are moved into the same neighbourhood, so "OTP", "PIN" and "password" end up living on the same street.

### Where embeddings appear

- **Words and tokens:** the first layer of every language model is a token embedding table (Chapter 39). word2vec (Tomas Mikolov and colleagues at Google, 2013) made learned word vectors famous.
- **Sentences and documents:** a model compresses a whole text into one vector for semantic search and RAG (Chapter 41).
- **Users and items:** recommendation systems learn a vector per user and per product.
- **Categories in tabular data:** a city, a blood group or a device type can have a small learned embedding instead of one-hot columns.

Once items are vectors, similarity is a dot product or **cosine similarity** (Chapter 36).

```python
import torch
import torch.nn.functional as F

a = torch.tensor([0.81, -0.20, 0.44, 0.10])   # "bank"
b = torch.tensor([0.77, -0.15, 0.52, 0.05])   # "account"
c = torch.tensor([-0.30, 0.90, -0.10, 0.62])  # "banana"

print(F.cosine_similarity(a, b, dim=0))   # close to 1: similar meaning
print(F.cosine_similarity(a, c, dim=0))   # negative here: unrelated
```

> **Difference:** **one-hot encoding vs embeddings.** One-hot vectors are fixed, very long, mostly zero and make every category equally different. Embeddings are short, dense, learned and place similar categories close together. Use one-hot for a handful of categories in classical ML; use embeddings for large vocabularies and inside neural networks.

> **Difference:** **trained embedding layer vs pre-trained embedding model.** An `nn.Embedding` layer starts random and learns vectors only for your task and data. A pre-trained embedding model (OpenAI's embeddings endpoint, sentence-transformers) has already learned general meaning from huge amounts of text, so its vectors are useful immediately for search and similarity. For text, start from a pre-trained model unless you have a lot of data.

> **In one line:** An embedding turns a discrete item such as a word or user ID into a short learned vector, so that similar items sit close together and the network can do maths on meaning.

> **Looking ahead:** Models such as OpenAI's CLIP showed that text and images can be embedded into the same vector space, so a picture of a pill bottle lands near the words "pill bottle". Embedding models that handle text, images and audio together are now offered by several providers. Expect more search and recommendation features to use one shared embedding space for every kind of input. For ScamShield AI, that could mean comparing a screenshot directly with known scam texts. What to learn now: how embeddings are trained and compared, especially cosine similarity and normalisation, because the same maths applies whatever the input is.

## 38.19 Transfer learning

### Do not start from zero

Training a good image model from scratch needs millions of labelled images and days of GPU time. **Transfer learning** takes a model already trained on a large data set (for example ImageNet's 1.2 million images, or trillions of tokens of text) and adapts it to your task with a small data set. The early layers have already learned general features (edges, textures, word meaning) that are useful almost everywhere. You only need to teach the last part your specific labels.

> **Analogy:** Hiring an experienced doctor and teaching her your hospital's systems takes a week. Training someone from school to doctor takes many years. A pre-trained model is the experienced doctor; fine-tuning is the induction week.

### Two approaches

```text
 pre-trained backbone (ResNet, BERT...)            new head
 ┌──────────────────────────────────────┐        ┌──────────┐
 │ early layers ─► middle ─► late layers│ ─────► │ Linear   │ ─► your classes
 │  edges          parts      objects   │        │ (new)    │
 └──────────────────────────────────────┘        └──────────┘

 1. Feature extraction: freeze the whole backbone, train only the head.
 2. Fine-tuning: train the head first, then unfreeze some or all of the
    backbone and continue with a much smaller learning rate.
```

| Approach | What trains | Data needed | Risk |
|---|---|---|---|
| **Feature extraction** | Only the new head | Small (hundreds of examples) | Lower ceiling if your images differ a lot from the pre-training data |
| **Fine-tuning** | Head plus some or all backbone layers | Medium (thousands) | Can overfit or "forget" useful features if the learning rate is too high |

### Fine-tuning a pre-trained ResNet on ScamShield screenshots

Suppose you have labelled screenshots organised in folders, one folder per class. `torchvision.datasets.ImageFolder` reads this layout and uses the folder names as labels.

```text
screenshots/
├── train/
│   ├── chat/            WhatsApp and SMS screenshots
│   ├── bank_page/       fake or real banking pages
│   ├── qr_code/
│   └── other/
└── val/
    ├── chat/
    ├── bank_page/
    ├── qr_code/
    └── other/
```

```python
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, models
from torchvision.transforms import v2

device = "cuda" if torch.cuda.is_available() else "cpu"

# 1. Load a ResNet-18 with ImageNet weights (downloaded and cached on first use)
weights = models.ResNet18_Weights.DEFAULT
model = models.resnet18(weights=weights)

# 2. Use exactly the preprocessing the model was trained with
eval_tf = weights.transforms()          # resize, crop, normalise with ImageNet stats
train_tf = v2.Compose([
    v2.RandomResizedCrop(224, scale=(0.85, 1.0)),   # mild zoom only: text must stay readable
    v2.ColorJitter(brightness=0.2, contrast=0.2),
    eval_tf,
])

train_set = datasets.ImageFolder("screenshots/train", transform=train_tf)
val_set = datasets.ImageFolder("screenshots/val", transform=eval_tf)
print(train_set.classes)                # ['bank_page', 'chat', 'other', 'qr_code']

train_loader = DataLoader(train_set, batch_size=32, shuffle=True, num_workers=4)
val_loader = DataLoader(val_set, batch_size=64, num_workers=4)

# 3. Freeze the backbone
for p in model.parameters():
    p.requires_grad = False

# 4. Replace the final layer (1000 ImageNet classes -> our 4 classes); new layers train
model.fc = nn.Linear(model.fc.in_features, len(train_set.classes))
model = model.to(device)

# 5. Stage 1: train only the head with a normal learning rate
optimizer = torch.optim.AdamW(model.fc.parameters(), lr=1e-3)
# ... run the train/evaluate loop from section 38.15 for a few epochs ...

# 6. Stage 2: unfreeze the last block and fine-tune with a much smaller learning rate
for p in model.layer4.parameters():
    p.requires_grad = True
optimizer = torch.optim.AdamW([
    {"params": model.layer4.parameters(), "lr": 1e-5},
    {"params": model.fc.parameters(), "lr": 1e-4},
])
# ... run a few more epochs, keeping the checkpoint with the best validation score ...
```

> **Common mistake:** Using different preprocessing at inference time than during training, for example forgetting to normalise with the ImageNet mean and standard deviation, or resizing to a different size. The model receives inputs it has never seen and accuracy drops sharply. Use `weights.transforms()` (or save your exact transform settings) and apply the same preprocessing in your serving code.

> **Common mistake:** Fine-tuning the whole pre-trained network with a high learning rate such as `1e-3` from the first step. The random new head sends large gradients into the backbone and destroys the useful features before the head has learned anything. This is called **catastrophic forgetting**. Train the head first, then unfreeze with a learning rate 10 to 100 times smaller.

### Transfer learning for text

For text, transfer learning almost always means starting from a pre-trained transformer from Hugging Face (BERT-style models for classification, multilingual models for Urdu and English). The pattern is the same: load the pre-trained model, add a classification head, fine-tune with a small learning rate. Chapter 39 shows the `transformers` library and Chapter 43 covers fine-tuning LLMs, including LoRA.

> **Difference:** **training from scratch vs transfer learning.** Training from scratch starts with random weights and needs a lot of data and compute; it makes sense only when your data is very different from anything public, or very large. Transfer learning starts from weights learned on a big related data set and adapts them; it needs far less data, trains in minutes to hours, and is the default choice for images and text.

> **Real-world example:** In **Pillpoint**, pharmacists sometimes upload a photo of a medicine box to add stock. A pre-trained image model fine-tuned on a few hundred photos per product category (tablets, syrups, injections, devices) can suggest the category automatically, and an OCR or vision-LLM step can read the brand name. Neither model needs to be trained from scratch.

> **In one line:** Transfer learning reuses a model pre-trained on a large data set, replaces its head and trains it briefly on your data, which gives strong results with little data and compute.

> **Looking ahead:** As pre-trained models grow, even fine-tuning every weight gets expensive. Methods such as **LoRA** train a small set of extra weights and leave the original model frozen, and they are already widely used to adapt large language and image models. Expect this kind of light adaptation to become the normal way teams customise models, with many small adapters sharing one base model. Training a large network from zero is likely to stay rare outside big labs. What to learn now: freezing layers, replacing heads and using small learning rates, the skills in this section, because adapter methods build directly on them (Chapter 43).

## 38.20 GPUs, TPUs and mixed precision

### Why deep learning runs on GPUs

Almost all the work in a neural network is matrix multiplication. A layer with 1,024 inputs and 1,024 outputs, applied to a batch of 128 examples, needs about 134 million multiply-add operations, and every one of them is independent of the others. A CPU has a small number of powerful cores (often 8 to 32) designed to run complicated, branching code one step after another. A **GPU** (graphics processing unit) has thousands of simpler cores designed to do the same small operation on many numbers at once. That is exactly the shape of deep learning maths.

```text
 CPU: a few strong workers             GPU: thousands of simple workers
 ┌────┐ ┌────┐ ┌────┐ ┌────┐           ┌─┬─┬─┬─┬─┬─┬─┬─┬─┬─┬─┬─┬─┬─┬─┬─┐
 │core│ │core│ │core│ │core│           ├─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┤
 └────┘ └────┘ └────┘ └────┘           ├─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┤
 good at: branching logic,             ├─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┼─┤
 web servers, databases                └─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┴─┘
                                       good at: the same maths on
                                       millions of numbers at once
```

> **The problem it solved:** GPUs were built for video games, where every pixel on the screen needs the same calculation 60 times a second. In 2007 NVIDIA released **CUDA**, a way to program its GPUs for general maths instead of only graphics. Researchers soon noticed that training neural networks on GPUs was many times faster than on CPUs. In 2012 Alex Krizhevsky, Ilya Sutskever and Geoffrey Hinton trained **AlexNet** on two consumer NVIDIA GPUs and won the ImageNet competition by a large margin. That result started the modern deep learning era, and it was only possible because GPU training made a big network practical in days instead of months.

> **Analogy:** Back to the mixing desk. A CPU is one expert sound engineer who turns knobs very quickly, one at a time. A GPU is a room of three thousand assistants, each with a hand on a few knobs, all turning at the same moment when you shout "now". For a desk with millions of knobs, the room of assistants wins easily.

### What limits you: memory, not only speed

The first wall you hit on a GPU is usually **VRAM**, the GPU's own memory. Everything the training step touches must fit in it at the same time:

| What is stored | Size (rough, per parameter or per example) |
|---|---|
| Weights | 4 bytes per parameter in float32 |
| Gradients | Another 4 bytes per parameter |
| Optimiser state | Adam keeps two running averages: 8 more bytes per parameter |
| Activations | Outputs of every layer, saved for backpropagation; grows with batch size and sequence length |

So training with Adam in float32 needs roughly **16 bytes per parameter** before activations. A 100-million-parameter model needs about 1.6 GB just for weights, gradients and optimiser state. A 7-billion-parameter LLM needs over 100 GB, which is why full fine-tuning of large models needs several data-centre GPUs and why techniques like LoRA exist (Chapter 43).

```python
import torch

def model_memory_mb(model: torch.nn.Module) -> float:
    """Approximate training memory for weights + grads + Adam state, in MB (float32)."""
    n_params = sum(p.numel() for p in model.parameters())
    return n_params * 16 / 1024**2

if torch.cuda.is_available():
    print(torch.cuda.get_device_name(0))                       # e.g. "NVIDIA GeForce RTX 4060"
    total = torch.cuda.get_device_properties(0).total_memory
    print(f"VRAM: {total / 1024**3:.1f} GB")
    print(f"allocated now: {torch.cuda.memory_allocated() / 1024**2:.0f} MB")
    print(f"peak so far:   {torch.cuda.max_memory_allocated() / 1024**2:.0f} MB")
```

> **Common mistake:** Seeing `torch.OutOfMemoryError: CUDA out of memory` and buying a bigger GPU straight away. First halve the batch size, use mixed precision (below), shorten the sequence length, or use **gradient accumulation** (section 38.22). Also check that you are not keeping old tensors alive, for example by appending `loss` instead of `loss.item()` to a list, which keeps the whole computation graph of every step in memory.

### Where to get a GPU

| Option | Good for | Notes |
|---|---|---|
| Your laptop CPU | Learning, tiny models like the MLP in 38.15 | Free, slow for images |
| Apple Silicon (`mps`) | Small and medium models on a Mac | Most PyTorch operations are supported |
| Consumer NVIDIA GPU | Serious experiments at home | VRAM (8 to 24 GB) decides what fits |
| Google Colab / Kaggle notebooks | Free or cheap GPUs and TPUs for learning | Sessions time out; save checkpoints to Drive |
| Cloud GPUs (AWS, GCP, Azure, specialised GPU clouds) | Large training runs, production serving | Billed per hour; stop instances when idle |

> **Warning:** Cloud GPU instances are billed for every hour they are running, whether or not your script is still training. A large instance left on over a weekend can cost more than a month of your normal hosting. Set a budget alert, shut instances down as soon as a run ends, and save checkpoints so you can stop and resume without losing work.

### TPUs and other accelerators

A **TPU** (Tensor Processing Unit) is a chip designed by Google only for neural network maths. Google first described TPUs publicly in 2016, after using them internally for products such as search and translation. TPUs are available through Google Cloud and in Colab. They work best with **JAX** and TensorFlow, which compile the whole computation for the chip through a compiler called **XLA**. PyTorch can use TPUs through the PyTorch/XLA package, but the experience is smoother on GPUs.

> **Difference:** **GPU vs TPU.** A GPU is a general parallel processor that runs almost any framework and any custom operation, and you can buy one for your desk. A TPU is a specialised Google chip that is very fast and cost-effective for large, regular workloads such as training transformers, but it is only available in Google's cloud and works best with JAX or TensorFlow. For learning and most PyTorch work, use a GPU; consider TPUs when you train large models with JAX on Google Cloud.

> **Note:** Other accelerators exist too: AMD GPUs (PyTorch supports them through ROCm), Apple's GPU and Neural Engine, AWS Trainium and Inferentia chips, and phone NPUs that run small models on device. The ideas in this chapter are the same on all of them.

### Number formats: float32, float16, bfloat16

A **floating-point** number is stored as a sign, an **exponent** (how big or small the number is) and a **mantissa** (how precise it is). Fewer bits mean less memory and faster maths, but less range or precision.

```text
 float32  ┌─┬────────┬───────────────────────┐  32 bits
          │s│exp: 8  │ mantissa: 23          │  range ~1e-38..3e38, precise
          └─┴────────┴───────────────────────┘
 float16  ┌─┬─────┬──────────┐                   16 bits
          │s│exp:5│mant: 10  │                   max ~65,504: overflows easily
          └─┴─────┴──────────┘
 bfloat16 ┌─┬────────┬───────┐                   16 bits
          │s│exp: 8  │mant: 7│                   same range as float32,
          └─┴────────┴───────┘                   less precision
```

- **float32** is PyTorch's default. Safe, but uses the most memory.
- **float16** halves memory and runs much faster on modern GPUs, but its small range means very small gradients can round to zero (**underflow**) and large values can become `inf` (**overflow**).
- **bfloat16** ("brain float", designed at Google Brain) keeps float32's range with less precision. Neural networks tolerate low precision well, so bfloat16 is now the usual choice for training on hardware that supports it (NVIDIA Ampere generation and newer, such as the A100 and RTX 30 series, and TPUs).

> **Difference:** **float16 vs bfloat16.** Both use 16 bits. float16 has more precision but a small range, so it needs **loss scaling** to stop gradients underflowing. bfloat16 has the same range as float32 but less precision, so it rarely overflows or underflows and needs no loss scaling. Use bfloat16 when your GPU supports it (`torch.cuda.is_bf16_supported()`); fall back to float16 with a `GradScaler` on older GPUs.

### Mixed precision training

**Mixed precision** means doing most of the maths (matrix multiplications, convolutions) in 16 bits while keeping the master copy of the weights and sensitive operations (sums, softmax, the loss) in float32. You get most of the speed and memory savings of 16-bit with the stability of 32-bit. PyTorch does this automatically with **autocast**, which picks the right precision for each operation.

```python
import torch
import torch.nn as nn

device = "cuda"
model = nn.Sequential(nn.Linear(512, 512), nn.ReLU(), nn.Linear(512, 10)).to(device)
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3)
loss_fn = nn.CrossEntropyLoss()

use_bf16 = torch.cuda.is_bf16_supported()
amp_dtype = torch.bfloat16 if use_bf16 else torch.float16
# The GradScaler is only needed for float16; enabled=False makes it a no-op
scaler = torch.amp.GradScaler("cuda", enabled=not use_bf16)

def train_step(x: torch.Tensor, y: torch.Tensor) -> float:
    optimizer.zero_grad()
    # Inside autocast, matmuls run in 16-bit; PyTorch keeps risky ops in float32
    with torch.autocast(device_type="cuda", dtype=amp_dtype):
        logits = model(x)
        loss = loss_fn(logits, y)
    # float16 only: multiply the loss so small gradients do not round to zero
    scaler.scale(loss).backward()
    scaler.step(optimizer)       # unscales the gradients, skips the step if any are inf/NaN
    scaler.update()              # adjusts the scale factor for the next step
    return loss.item()

x = torch.randn(256, 512, device=device)
y = torch.randint(0, 10, (256,), device=device)
print(train_step(x, y))
```

The backward pass and the optimiser step stay outside the `autocast` block. Only the forward pass and the loss go inside it.

> **Tip:** Two one-line speed-ups for NVIDIA GPUs: `torch.set_float32_matmul_precision("high")` lets float32 matrix multiplications use the faster **TF32** format on Ampere and newer GPUs, and `model = torch.compile(model)` (PyTorch 2.0 and later) compiles the model into faster fused GPU code. Measure before and after; the first steps after `torch.compile` are slow because compilation happens then.

> **Note:** For **inference**, you can go further than mixed precision. Many models run fine fully in bfloat16 or float16, and LLMs are often **quantised** to 8-bit or 4-bit integers so they fit on smaller GPUs or laptops. Chapter 39 covers quantisation and GGUF files for running models locally.

> **Real-world example:** **ScamShield AI** runs on a small cloud server without a GPU. The screenshot classifier from section 38.19 is trained on a rented GPU or in Colab with bfloat16 autocast, then exported and served on CPU, where a ResNet-18 classifies one image in a fraction of a second. Paying for a GPU only during training, and not for serving, keeps the monthly bill close to that of a normal API server.

> **In one line:** GPUs make deep learning practical because they do the same maths on thousands of numbers at once; VRAM is usually the limit, and mixed precision with `torch.autocast` (bfloat16 where possible) roughly halves memory and speeds training up.

> **From the past:** In 2017 researchers from **NVIDIA and Baidu**, led by **Paulius Micikevicius**, published "Mixed Precision Training". Training in float16 had been tempting because it uses half the memory, but small gradients rounded to zero and training failed. The paper combined three tricks: keep a float32 master copy of the weights, do most maths in float16, and multiply the loss by a large number before backpropagation so that small gradients survive, then divide it back out. With these tricks, many kinds of networks reached the same accuracy as in float32. This **loss scaling** is what `GradScaler` does for you today. The lesson for you: lower precision is safe only when you know which numbers need the extra range, so keep the scaler on whenever you train in float16.

## 38.21 PyTorch vs TensorFlow/Keras vs JAX

### Three frameworks, one set of ideas

Everything you learned in this chapter (tensors, automatic gradients, layers, losses, optimisers, training loops) exists in all three major frameworks. They differ in style, ecosystem and where they are strongest.

> **The problem it solved:** Before modern frameworks, researchers wrote gradient code by hand or used early libraries such as **Theano** (University of Montreal) and **Torch** (written in the Lua language). Google released **TensorFlow** in 2015; early versions made you build a static graph first and run it later in a "session", which was powerful for deployment but awkward to debug. **Keras**, created by François Chollet, offered a much simpler high-level API and later became TensorFlow's official interface. Meta (then Facebook) released **PyTorch** in 2016 with an "eager" style: code runs line by line like normal Python, so you can print and debug anything. Researchers moved to PyTorch quickly. Google later built **JAX**, which takes NumPy-style code and adds automatic gradients and compilation with XLA, for very fast large-scale research on GPUs and TPUs.

### The same model in each framework

A small classifier with one hidden layer, written three ways.

PyTorch, as in the rest of this chapter:

```python
import torch
import torch.nn as nn

model = nn.Sequential(nn.Linear(20, 64), nn.ReLU(), nn.Linear(64, 2))
optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)
loss_fn = nn.CrossEntropyLoss()

x, y = torch.randn(32, 20), torch.randint(0, 2, (32,))
optimizer.zero_grad()
loss = loss_fn(model(x), y)
loss.backward()
optimizer.step()
print(loss.item())
```

Keras (Keras 3 can run on TensorFlow, JAX or PyTorch as its "backend"). The training loop is hidden inside `fit`:

```python
import numpy as np
import keras

model = keras.Sequential([
    keras.Input(shape=(20,)),
    keras.layers.Dense(64, activation="relu"),
    keras.layers.Dense(2),                      # logits
])
model.compile(
    optimizer=keras.optimizers.Adam(learning_rate=1e-3),
    loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True),
    metrics=["accuracy"],
)

x = np.random.randn(1000, 20).astype("float32")
y = np.random.randint(0, 2, size=(1000,))
model.fit(x, y, batch_size=32, epochs=3, validation_split=0.1)
```

JAX is functional: parameters are plain data passed into pure functions, and `jax.grad` turns a loss function into a gradient function. Libraries such as Flax and Optax add layers and optimisers; this version uses only JAX to show the idea:

```python
import jax
import jax.numpy as jnp

def init_params(key):
    k1, k2 = jax.random.split(key)              # JAX random numbers need explicit keys
    return {
        "w1": jax.random.normal(k1, (20, 64)) * 0.1, "b1": jnp.zeros(64),
        "w2": jax.random.normal(k2, (64, 2)) * 0.1, "b2": jnp.zeros(2),
    }

def forward(params, x):
    h = jax.nn.relu(x @ params["w1"] + params["b1"])
    return h @ params["w2"] + params["b2"]       # logits

def loss_fn(params, x, y):
    logits = forward(params, x)
    log_probs = jax.nn.log_softmax(logits)
    return -jnp.mean(log_probs[jnp.arange(y.shape[0]), y])

@jax.jit                                         # compile the whole step with XLA
def train_step(params, x, y, lr=1e-2):
    loss, grads = jax.value_and_grad(loss_fn)(params, x, y)
    # Plain SGD: new_param = param - lr * grad, applied to every leaf of the dict
    new_params = jax.tree_util.tree_map(lambda p, g: p - lr * g, params, grads)
    return new_params, loss

key = jax.random.PRNGKey(0)
params = init_params(key)
x = jax.random.normal(key, (32, 20))
y = jax.random.randint(key, (32,), 0, 2)
params, loss = train_step(params, x, y)
print(loss)
```

### How they compare

| | PyTorch | TensorFlow / Keras | JAX |
|---|---|---|---|
| Made by | Meta, now the PyTorch Foundation | Google (Keras by François Chollet) | Google |
| Style | Object-oriented, eager, "just Python" | High-level `fit()` API; graph compiled under the hood | Functional: pure functions, `grad`, `jit`, `vmap` |
| Learning curve | Moderate | Easiest for standard models | Steepest |
| Research use | Dominant | Smaller than it was | Strong in large-scale research |
| Hugging Face models | Almost all have PyTorch weights | Some | Some (via Flax) |
| Deployment | TorchScript/`torch.export`, ONNX, ExecuTorch for mobile | TF Serving, TensorFlow Lite / LiteRT for mobile, TensorFlow.js | Usually exported or served with custom code |
| Hardware | GPUs first; TPUs via PyTorch/XLA | GPUs and TPUs | GPUs and TPUs, very good on TPUs |

> **Difference:** **PyTorch vs TensorFlow/Keras.** PyTorch gives you an explicit training loop in normal Python, which is easy to debug and customise and is what most research code and Hugging Face models use. Keras hides the loop behind `compile` and `fit`, which is quicker for standard models, and the TensorFlow ecosystem has mature tools for mobile (TensorFlow Lite) and the browser (TensorFlow.js). Learn PyTorch first; read Keras when a tutorial or a mobile deployment path needs it.

> **Difference:** **PyTorch vs JAX.** PyTorch models are objects that hold their own parameters and change them in place. JAX code is made of pure functions: you pass parameters in and get new parameters out, and transformations such as `jax.grad` (gradients), `jax.jit` (compilation) and `jax.vmap` (automatic batching) compose cleanly. JAX can be faster at large scale, especially on TPUs, but it asks you to think functionally. Choose JAX when you join a team or project that already uses it.

> **Tip:** For a Flutter app such as **NOX** or **BloodBridge**, the framework you train in matters less than the format you ship. A PyTorch model can be exported to ONNX, and from there converted or run with an on-device runtime. If on-device inference is the main goal from day one, check which runtime your mobile stack supports best before you start training.

> **In one line:** PyTorch, Keras and JAX implement the same ideas; PyTorch is the default for learning, research and Hugging Face, Keras is the simplest high-level API, and JAX is a functional, compiled framework that shines at large scale on TPUs.

> **Looking ahead:** The walls between frameworks are getting lower. Keras 3 can run on TensorFlow, JAX or PyTorch, Hugging Face libraries load the same models in more than one framework, and export formats such as ONNX let a model trained in one tool run in another. Expect the choice of framework to matter less over time, and the choice of model format and serving tool to matter more. Expect PyTorch to stay the most common starting point for open models. What to learn now: learn one framework deeply (PyTorch is the safe choice), and learn the shared ideas of tensors, autograd, modules and training loops well enough to read code in the others.

## 38.22 Practical training tips and debugging

### Why neural networks fail silently

A bug in a NestJS controller usually throws an error. A bug in a training script usually does not. The code runs, the loss goes down a little, and the model is quietly worse than it should be. A wrong label mapping, a missing `model.eval()`, a softmax in the wrong place or a learning rate ten times too high all produce a model that "works" but disappoints. Good deep learning engineers therefore work in small, checked steps and are suspicious of every result.

> **Analogy:** On the mixing desk, a broken cable does not stop the music. The song just sounds slightly wrong, and you only find the fault by testing one channel at a time. Debugging a network is the same: isolate one piece, confirm it behaves as expected, then add the next.

### A recipe for a new project

1. **Look at the data.** Print 20 random examples with their labels. Check class balance, duplicates, empty texts, wrong labels and train/test leakage (the same message in both splits).
2. **Build a simple baseline.** Predict the most common class, then train a classical model (TF-IDF and logistic regression from Chapter 37). The network must beat these numbers to be worth its cost.
3. **Start with a small, standard model** and default settings: AdamW, learning rate `1e-3` (or `1e-5` to `5e-5` when fine-tuning a pre-trained transformer), batch size 32 to 128.
4. **Overfit one batch** (next section). If you cannot, there is a bug.
5. **Train on the full data** and watch both training and validation curves.
6. **Regularise only when you see overfitting:** augmentation, dropout, weight decay, early stopping.
7. **Tune one thing at a time,** learning rate first, and keep notes of every run.

### Overfit a single batch first

A correct model with a correct loss can memorise a tiny batch almost perfectly. This is the fastest test of your whole pipeline.

```python
import torch
import torch.nn as nn

def overfit_one_batch(model, loader, loss_fn, device, steps=300, lr=1e-3):
    """The loss should fall close to zero. If it does not, something is broken."""
    model.train()
    x, y = next(iter(loader))                  # one fixed batch
    x, y = x.to(device), y.to(device)
    optimizer = torch.optim.Adam(model.parameters(), lr=lr)
    for step in range(steps):
        optimizer.zero_grad()
        loss = loss_fn(model(x), y)
        loss.backward()
        optimizer.step()
        if step % 50 == 0:
            print(f"step {step:3d}  loss {loss.item():.4f}")
    return loss.item()
```

If the loss stays flat, check in this order: is `optimizer.step()` called, are the parameters you pass to the optimiser the model's real parameters, do the labels match the inputs, is the loss right for the output (next table), and is the learning rate sensible.

> **Tip:** Check the loss at step zero too. With `C` balanced classes and a freshly initialised model, cross-entropy should start near `ln(C)`: about 0.69 for 2 classes and 2.30 for 10 classes. A much larger starting loss usually means a bad initialisation, unnormalised inputs, or logits passed through softmax twice.

### Loss, output and label checklist

Most "it trains but badly" bugs are a mismatch between the last layer, the loss function and the label format.

| Task | Last layer output | Loss | Labels |
|---|---|---|---|
| Binary classification | `(B, 1)` raw logits | `nn.BCEWithLogitsLoss` | float tensor of 0.0 / 1.0, shape `(B, 1)` |
| Multi-class (one label) | `(B, C)` raw logits | `nn.CrossEntropyLoss` | `long` class indices, shape `(B,)` |
| Multi-label (many can be true) | `(B, C)` raw logits | `nn.BCEWithLogitsLoss` | float 0/1 matrix, shape `(B, C)` |
| Regression | `(B, 1)` raw values | `nn.MSELoss` or `nn.L1Loss` | float, shape `(B, 1)` |

> **Common mistake:** Adding `nn.Softmax()` or `nn.Sigmoid()` as the last layer and then using `nn.CrossEntropyLoss` or `nn.BCEWithLogitsLoss`. These losses already apply softmax or sigmoid internally in a numerically stable way, so the probabilities get squashed twice and training becomes slow and poor. Output raw logits during training; apply `softmax` or `sigmoid` only when you need probabilities at prediction time.

> **Common mistake:** Labels of shape `(B,)` with predictions of shape `(B, 1)` in `MSELoss` or `BCEWithLogitsLoss`. PyTorch broadcasts them to `(B, B)` (MSE warns about this; BCE raises an error), and the loss compares every prediction with every label. Make shapes match exactly with `y = y.float().unsqueeze(1)` or `logits.squeeze(1)`.

### When the loss becomes NaN

`nan` (not a number) or `inf` in the loss means some value exploded. Once a NaN appears, it spreads to every weight and the run is ruined.

| Likely cause | Fix |
|---|---|
| Learning rate too high | Lower it by 3 to 10 times; add warm-up |
| Exploding gradients (RNNs, deep nets) | Gradient clipping (below) |
| `log(0)` or division by zero in a custom loss | Use the built-in losses, or add a small epsilon |
| Bad input data (NaN in a CSV column, huge unscaled values) | Check `torch.isnan(x).any()`; normalise inputs |
| float16 overflow | Use bfloat16, or float16 with `GradScaler` |

```python
import torch

# Stop at the first non-finite loss and say where it happened
def check_finite(loss: torch.Tensor, step: int) -> None:
    if not torch.isfinite(loss):
        raise RuntimeError(f"Loss became {loss.item()} at step {step}")

# For deep investigation only: very slow, but reports the operation that produced NaN
# torch.autograd.set_detect_anomaly(True)
```

### Gradient clipping

**Gradient clipping** caps the total size (norm) of the gradients before each update, so one unusual batch cannot throw the weights far away. It is standard for RNNs and transformers.

```python
loss.backward()
# Rescale all gradients so their combined norm is at most 1.0; returns the norm before clipping
grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
optimizer.step()
```

Log `grad_norm` along with the loss. A gradient norm that suddenly jumps by 100 times is an early warning of instability.

> **Note:** With a float16 `GradScaler`, call `scaler.unscale_(optimizer)` before `clip_grad_norm_`, otherwise you clip the scaled gradients with the wrong threshold.

### Gradient accumulation: a big batch on a small GPU

If a batch of 64 does not fit in VRAM, run 4 batches of 16, add up their gradients and step once. The result is close to a real batch of 64. This works because gradients accumulate by default (section 38.11).

```python
accum_steps = 4                                    # effective batch = 16 * 4 = 64
optimizer.zero_grad()
for i, (x, y) in enumerate(train_loader):          # loader built with batch_size=16
    x, y = x.to(device), y.to(device)
    loss = loss_fn(model(x), y) / accum_steps      # divide so the sum is an average
    loss.backward()                                # gradients add up across mini-batches
    if (i + 1) % accum_steps == 0:
        optimizer.step()
        optimizer.zero_grad()
```

> **Difference:** **gradient accumulation vs a larger batch size.** A larger batch computes the gradient over all examples in one forward and backward pass; it is faster but needs more memory. Gradient accumulation computes the same average over several smaller passes; it needs less memory but takes more time per update. Batch normalisation statistics still see only the small batch, so with batch norm the two are not exactly equal.

### Reproducibility

You should be able to rerun an experiment and get almost the same numbers. Otherwise you cannot tell whether a change helped or whether you got lucky.

```python
import random
import numpy as np
import torch

def set_seed(seed: int = 42) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)              # also seeds all CUDA devices
    # Optional, slower: force deterministic GPU algorithms where available
    # torch.use_deterministic_algorithms(True)
```

Also record the exact library versions (`uv pip freeze > requirements.txt`), the data version, and every hyperparameter. Run important comparisons with two or three different seeds; if the difference between two settings is smaller than the difference between seeds, it is noise.

> **Tip:** Track experiments with a tool instead of a spreadsheet. **TensorBoard** (`torch.utils.tensorboard.SummaryWriter`) is free and local; **Weights & Biases** and **MLflow** add run comparison, saved configs and model files. Chapter 43 covers experiment tracking in MLOps.

### Symptoms and fixes

| Symptom | Probable cause | First thing to try |
|---|---|---|
| Loss does not move at all | Optimiser not stepping, frozen params, LR far too low | Overfit one batch; print `p.grad` of a layer |
| Loss jumps around and never settles | LR too high, batch too small | Lower LR, add warm-up, larger batch |
| Loss becomes NaN | Explosion, bad data, float16 overflow | Table above; clip gradients |
| Train accuracy high, val low | Overfitting or leakage differences | Augmentation, dropout, weight decay, more data |
| Val accuracy suspiciously near 100% | Data leakage | Look for duplicates across splits |
| Good validation, poor in production | Different preprocessing, data drift | Share preprocessing code; log live inputs |
| Accuracy fine, but useless on the rare class | Class imbalance | Precision/recall per class, class weights (Chapter 37) |
| GPU utilisation low | Data loading is the bottleneck | More `num_workers`, `pin_memory`, faster decoding |
| Results change when you rerun | Unseeded randomness | `set_seed`, several seeds |

> **Common mistake:** Measuring only accuracy on an imbalanced problem. If 95% of messages are not scams, a model that always says "safe" is 95% accurate and catches zero scams. For ScamShield and BloodBridge-style problems, look at precision, recall and F1 for the class you care about, and pass `pos_weight` to `BCEWithLogitsLoss` or class weights to `CrossEntropyLoss` when one class is rare.

> **Remember:** Look at the data, beat a baseline, overfit one batch, then scale up. Change one thing at a time and write down every run.

> **In one line:** Most training bugs are silent, so you debug a network by checking the data, the starting loss, the output/loss/label match and the ability to overfit one batch before you train for real.

> **From the past:** In 2018 **John Zech** and colleagues published a study in PLOS Medicine on CNNs that detected pneumonia from chest X-rays collected at several US hospital systems. The models did well on X-rays from the hospitals they were trained on, but worse on X-rays from a hospital they had not seen. The researchers found that the networks could tell which hospital an X-ray came from, using details such as markings on the image, and the hospitals had different rates of pneumonia. Part of what looked like medical skill was the model recognising the hospital. This is called **shortcut learning**, and it fails silently because the loss and accuracy look fine. The lesson for you: test on data from a new source, such as messages from a different telecom network, and look at what the model pays attention to.

## 38.23 Putting it all together: a scam-message network for ScamShield AI

In this section you train a small neural network that reads the raw text of an SMS or WhatsApp message and returns the probability that it is a scam. You then serve it from FastAPI so the ScamShield AI Flutter app can call it. Every piece comes from an earlier section: the tokens become embeddings (38.18), the batches are padded by a custom `collate_fn` (38.13), the loop is the five-line loop (38.14), early stopping and checkpoints follow 38.15, mixed precision follows 38.20, and the checks follow 38.22.

The model does not replace the LLM. It is the cheap first filter from Chapter 36 (section 36.17): it answers confidently on most messages in a few milliseconds on a CPU, and only the unclear ones go to the OpenAI API (Chapter 40).

### The plan

```text
 data/messages.csv  (text, label)
        │
        ▼  tokenize: lowercase, URLs -> <url>, numbers -> <num>
 ["your", "account", "is", "blocked", "click", "<url>"]
        │
        ▼  vocab (built from the training split only)
 [12, 45, 7, 98, 31, 3]
        │
        ▼  collate_batch: pad every message to the longest in the batch
 (B, T) LongTensor of token IDs, 0 = padding
        │
        ▼  ScamTextNet
 nn.Embedding ─► masked mean + max pooling ─► MLP ─► 1 logit
        │
        ▼  BCEWithLogitsLoss (pos_weight for the rare scam class)
 train / validate / early stop / save best checkpoint
        │
        ▼  serve.py (FastAPI)
 POST /predict  {"text": "..."}  ->  {"scam_probability": 0.97, ...}
```

### Project structure

```text
scamshield-dl/
├── .venv/                  virtual environment (not committed)
├── data/
│   └── messages.csv        labelled messages: text,label (not committed)
├── checkpoints/
│   └── scam_textnet.pt     best checkpoint, written by train.py (not committed)
├── scam_model.py           shared code: tokenizer, Dataset, collate, model
├── train.py                training script
├── serve.py                FastAPI inference server
├── requirements.txt        torch, pandas, scikit-learn, fastapi[standard]
└── .gitignore              .venv/, data/, checkpoints/
```

The data file has one message per row. Roman Urdu, Urdu script and English are mixed, as in real ScamShield traffic:

```text
text,label
"Your HBL account is blocked. Verify now at http://hbl-verify.xyz",1
"Mubarak ho! Aap ne 50000 ka inaam jeeta hai, abhi call karein 03001234567",1
"Ammi, I will be late today, dinner mat banana",0
"Your OTP for Daraz is 4821. Do not share it with anyone.",0
```

> **Key idea:** Put the tokenizer, the vocabulary handling and the model class in one shared module (`scam_model.py`) that both `train.py` and `serve.py` import. The model only works if serving turns text into IDs in exactly the same way that training did.

### Shared code: `scam_model.py`

```python
"""Shared by train.py and serve.py: tokenizer, dataset, batching and model."""
import random
import re
from collections import Counter
from typing import Iterable

import numpy as np
import torch
import torch.nn as nn
from torch.nn.utils.rnn import pad_sequence
from torch.utils.data import Dataset

PAD, UNK = 0, 1                                    # reserved token IDs
URL_RE = re.compile(r"https?://\S+|www\.\S+")
NUM_RE = re.compile(r"\d+")
TOKEN_RE = re.compile(r"<url>|<num>|[a-z\u0600-\u06ff]+")   # Latin letters + Urdu script


def tokenize(text: str) -> list[str]:
    """Lowercase, replace links and numbers with placeholders, split into words."""
    text = URL_RE.sub(" <url> ", text.lower())     # every link looks the same to the model
    text = NUM_RE.sub(" <num> ", text)             # phone numbers, amounts, OTPs
    return TOKEN_RE.findall(text)


def build_vocab(texts: Iterable[str], min_freq: int = 2, max_size: int = 20_000) -> dict:
    """Map each frequent word to an integer ID. Rare words become <unk>."""
    counts = Counter(tok for t in texts for tok in tokenize(t))
    vocab = {"<pad>": PAD, "<unk>": UNK}
    for tok, c in counts.most_common(max_size):
        if c < min_freq:
            break                                  # most_common is sorted, so stop here
        vocab[tok] = len(vocab)
    return vocab


def encode(text: str, vocab: dict, max_len: int) -> list[int]:
    ids = [vocab.get(tok, UNK) for tok in tokenize(text)][:max_len]
    return ids or [UNK]                            # never return an empty sequence


class ScamTextDataset(Dataset):
    def __init__(self, texts: list[str], labels: list[int], vocab: dict, max_len: int):
        self.items = [torch.tensor(encode(t, vocab, max_len)) for t in texts]   # int64
        self.labels = torch.tensor(labels, dtype=torch.float32)

    def __len__(self) -> int:
        return len(self.labels)

    def __getitem__(self, i: int):
        return self.items[i], self.labels[i]       # (T_i,) IDs and a scalar label


def collate_batch(batch):
    """Messages have different lengths, so pad them into one (B, T_max) tensor."""
    ids, labels = zip(*batch)
    padded = pad_sequence(list(ids), batch_first=True, padding_value=PAD)  # (B, T_max)
    return padded, torch.stack(labels).unsqueeze(1)                        # (B, 1)


class ScamTextNet(nn.Module):
    """Embeddings -> masked mean and max pooling -> small MLP -> one scam logit."""

    def __init__(self, vocab_size: int, embed_dim: int = 64, hidden: int = 64,
                 dropout: float = 0.3):
        super().__init__()
        self.embed = nn.Embedding(vocab_size, embed_dim, padding_idx=PAD)
        self.head = nn.Sequential(
            nn.Linear(2 * embed_dim, hidden),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(hidden, 1),                  # a logit: no sigmoid here (38.5)
        )

    def forward(self, ids: torch.Tensor) -> torch.Tensor:
        mask = (ids != PAD).unsqueeze(-1)                          # (B, T, 1) True = real
        e = self.embed(ids)                                        # (B, T, D)
        mean = (e * mask).sum(dim=1) / mask.sum(dim=1).clamp(min=1)          # (B, D)
        maxp = e.masked_fill(~mask, float("-inf")).max(dim=1).values         # (B, D)
        return self.head(torch.cat([mean, maxp], dim=1))           # (B, 1)


def set_seed(seed: int = 42) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
```

The model is deliberately small. Mean pooling gives the overall "feel" of the message, and max pooling picks up the single strongest signal, such as one `<url>` or the word "inaam" (prize). The mask makes sure padding never takes part in either. Because `encode` never returns an empty list, every row has at least one real token, so the max is never `-inf`.

```text
 batch before collate_batch          after (B=3, T_max=4), 0 = <pad>
 [12, 45, 7, 98]                     [[12, 45,  7, 98],
 [31, 2, 3]                    ──►    [31,  2,  3,  0],
 [88]                                 [88,  0,  0,  0]]
 mask = ids != 0                     [[T, T, T, T], [T, T, T, F], [T, F, F, F]]
```

> **Difference:** **padding to the longest message in the batch vs padding to a fixed length.** Padding every message to a fixed `max_len` (say 64) is simple, but a batch of short "ok, see you" messages then spends most of its compute on padding. Padding inside `collate_fn` to the longest message in each batch keeps tensors as small as possible. Both need a mask so that padding does not change the result, and both still need `max_len` as an upper limit so one very long message cannot use all the memory.

> **Common mistake:** Building the vocabulary from the whole data set before splitting it. Words that appear only in the validation or test messages then get their own IDs, and the scores look better than they will be on real traffic. This is the same leakage problem as fitting a scaler on all the data (Chapter 37). Build the vocabulary from the training split only.

### The training script: `train.py`

```python
"""Train ScamTextNet and save the checkpoint with the best validation loss."""
from pathlib import Path

import pandas as pd
import torch
import torch.nn as nn
from sklearn.model_selection import train_test_split
from torch.utils.data import DataLoader

from scam_model import ScamTextDataset, ScamTextNet, build_vocab, collate_batch, set_seed

CONFIG = {
    "csv": "data/messages.csv",
    "checkpoint": "checkpoints/scam_textnet.pt",
    "max_len": 64,
    "batch_size": 64,
    "lr": 1e-3,
    "weight_decay": 1e-2,
    "epochs": 30,
    "patience": 4,                     # early stopping: epochs without improvement
    "model": {"embed_dim": 64, "hidden": 64, "dropout": 0.3},
}


@torch.no_grad()
def evaluate(model, loader, loss_fn, device, threshold: float = 0.5) -> dict:
    model.eval()                                   # dropout off (38.9)
    total, n, tp, fp, fn = 0.0, 0, 0, 0, 0
    for ids, y in loader:
        ids, y = ids.to(device), y.to(device)
        logits = model(ids)
        total += loss_fn(logits, y).item() * ids.size(0)
        n += ids.size(0)
        pred = (torch.sigmoid(logits) >= threshold).float()
        tp += ((pred == 1) & (y == 1)).sum().item()
        fp += ((pred == 1) & (y == 0)).sum().item()
        fn += ((pred == 0) & (y == 1)).sum().item()
    precision = tp / max(tp + fp, 1)
    recall = tp / max(tp + fn, 1)
    f1 = 2 * precision * recall / max(precision + recall, 1e-9)
    return {"loss": total / n, "precision": precision, "recall": recall, "f1": f1}


def main() -> None:
    set_seed(42)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    use_amp = device == "cuda" and torch.cuda.is_bf16_supported()   # bfloat16 (38.20)
    amp_device = "cuda" if device == "cuda" else "cpu"

    # 1. Data: stratified 80/10/10 split keeps the scam ratio equal in every part
    df = pd.read_csv(CONFIG["csv"]).dropna(subset=["text", "label"])
    train_df, rest = train_test_split(
        df, test_size=0.2, stratify=df["label"], random_state=42)
    val_df, test_df = train_test_split(
        rest, test_size=0.5, stratify=rest["label"], random_state=42)

    vocab = build_vocab(train_df["text"])          # training split only
    print(f"train {len(train_df)} | val {len(val_df)} | test {len(test_df)} "
          f"| vocab {len(vocab)}")

    def make_loader(part: pd.DataFrame, shuffle: bool) -> DataLoader:
        ds = ScamTextDataset(part["text"].tolist(), part["label"].tolist(),
                             vocab, CONFIG["max_len"])
        return DataLoader(ds, batch_size=CONFIG["batch_size"], shuffle=shuffle,
                          collate_fn=collate_batch, pin_memory=(device == "cuda"))

    train_loader = make_loader(train_df, shuffle=True)
    val_loader = make_loader(val_df, shuffle=False)
    test_loader = make_loader(test_df, shuffle=False)

    # 2. Model, loss, optimiser, schedule
    model_config = {"vocab_size": len(vocab), **CONFIG["model"]}
    model = ScamTextNet(**model_config).to(device)

    n_pos = int(train_df["label"].sum())
    n_neg = len(train_df) - n_pos
    pos_weight = torch.tensor([n_neg / max(n_pos, 1)], device=device)  # rare class (38.22)
    loss_fn = nn.BCEWithLogitsLoss(pos_weight=pos_weight)

    optimizer = torch.optim.AdamW(model.parameters(), lr=CONFIG["lr"],
                                  weight_decay=CONFIG["weight_decay"])
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=CONFIG["epochs"])

    # 3. Train with early stopping on validation loss
    ckpt_path = Path(CONFIG["checkpoint"])
    ckpt_path.parent.mkdir(parents=True, exist_ok=True)
    best_val, bad_epochs = float("inf"), 0

    for epoch in range(1, CONFIG["epochs"] + 1):
        model.train()
        total, n = 0.0, 0
        for ids, y in train_loader:
            ids = ids.to(device, non_blocking=True)
            y = y.to(device, non_blocking=True)
            optimizer.zero_grad()                                   # 1
            with torch.autocast(device_type=amp_device, dtype=torch.bfloat16,
                                enabled=use_amp):
                loss = loss_fn(model(ids), y)                       # 2 and 3
            loss.backward()                                         # 4
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()                                        # 5
            total += loss.item() * ids.size(0)
            n += ids.size(0)
        scheduler.step()                                            # once per epoch

        val = evaluate(model, val_loader, loss_fn, device)
        print(f"epoch {epoch:2d} | train {total / n:.4f} | val {val['loss']:.4f} "
              f"| P {val['precision']:.3f} R {val['recall']:.3f} F1 {val['f1']:.3f}")

        if val["loss"] < best_val:
            best_val, bad_epochs = val["loss"], 0
            torch.save({                       # everything serve.py needs, nothing more
                "model": model.state_dict(),
                "model_config": model_config,
                "vocab": vocab,
                "max_len": CONFIG["max_len"],
                "epoch": epoch,
                "val_loss": best_val,
            }, ckpt_path)
        else:
            bad_epochs += 1
            if bad_epochs >= CONFIG["patience"]:
                print(f"early stopping at epoch {epoch}")
                break

    # 4. Test once, with the best checkpoint, never during training
    ckpt = torch.load(ckpt_path, map_location=device, weights_only=True)
    model.load_state_dict(ckpt["model"])
    test = evaluate(model, test_loader, loss_fn, device)
    print(f"best epoch {ckpt['epoch']} | test P {test['precision']:.3f} "
          f"R {test['recall']:.3f} F1 {test['f1']:.3f}")


if __name__ == "__main__":             # required if you later set num_workers > 0 (38.13)
    main()
```

```bash
uv pip install torch pandas scikit-learn "fastapi[standard]"
python train.py
```

A run on a few thousand labelled messages looks something like this (illustrative values; yours depend on the data):

```text
train 3200 | val 400 | test 400 | vocab 4180
epoch  1 | train 0.8721 | val 0.6390 | P 0.612 R 0.905 F1 0.730
epoch  5 | train 0.2904 | val 0.3011 | P 0.861 R 0.924 F1 0.891
epoch 10 | train 0.1307 | val 0.2588 | P 0.902 R 0.933 F1 0.917
epoch 14 | train 0.0815 | val 0.2795 | P 0.910 R 0.919 F1 0.914
early stopping at epoch 14
best epoch 10 | test P 0.894 R 0.927 F1 0.910
```

Read it with the table from section 38.15. Training loss keeps falling, but validation loss is lowest at epoch 10 and then rises: the model has started to memorise. Early stopping keeps the epoch 10 weights. Recall is a little higher than precision because `pos_weight` makes a missed scam cost more than a false alarm, which is the right trade-off for a scam detector.

> **Tip:** Before the first full run, call `overfit_one_batch(model, train_loader, loss_fn, device)` from section 38.22. The loss should fall close to zero within a few hundred steps. If it does not, fix that first; a longer training run will not fix a broken pipeline.

> **Difference:** **the training checkpoint vs the serving checkpoint.** The resumable checkpoint from section 38.14 also stores the optimiser and scheduler state so training can continue. The file saved here holds only what inference needs: the weights, the model configuration, the vocabulary and `max_len`. It is smaller, and serving code cannot accidentally depend on training-only state. Save both kinds when training runs are long.

### Serving it with FastAPI: `serve.py`

The server loads the checkpoint once at start-up in FastAPI's `lifespan` handler (Chapter 26), keeps the model in memory and answers each request with one forward pass in `torch.inference_mode()`.

```python
"""FastAPI server for the ScamShield text model. Run: fastapi dev serve.py"""
from contextlib import asynccontextmanager

import torch
from fastapi import FastAPI
from pydantic import BaseModel, Field

from scam_model import ScamTextNet, encode

CHECKPOINT = "checkpoints/scam_textnet.pt"
SAFE_BELOW, SCAM_ABOVE = 0.2, 0.9          # thresholds chosen on the validation set
state: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # weights_only=True: load tensors and plain Python types only, never run code
    ckpt = torch.load(CHECKPOINT, map_location="cpu", weights_only=True)
    model = ScamTextNet(**ckpt["model_config"])
    model.load_state_dict(ckpt["model"])
    model.eval()                           # dropout off, or predictions turn random
    state.update(model=model, vocab=ckpt["vocab"], max_len=ckpt["max_len"])
    yield
    state.clear()


app = FastAPI(title="ScamShield text model", lifespan=lifespan)


class Message(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class Prediction(BaseModel):
    scam_probability: float
    verdict: str                           # "safe", "scam" or "check_with_llm"


@app.post("/predict", response_model=Prediction)
def predict(msg: Message) -> Prediction:   # plain def: FastAPI runs it in a thread pool
    ids = torch.tensor([encode(msg.text, state["vocab"], state["max_len"])])   # (1, T)
    with torch.inference_mode():
        prob = torch.sigmoid(state["model"](ids)).item()
    if prob < SAFE_BELOW:
        verdict = "safe"
    elif prob > SCAM_ABOVE:
        verdict = "scam"
    else:
        verdict = "check_with_llm"         # hand over to the OpenAI step (Chapter 40)
    return Prediction(scam_probability=round(prob, 4), verdict=verdict)
```

```bash
fastapi dev serve.py                       # development server on http://127.0.0.1:8000

curl -X POST http://127.0.0.1:8000/predict \
  -H "Content-Type: application/json" \
  -d '{"text": "Aap ka account band ho gaya hai, verify karein http://bit.ly/x1"}'
# {"scam_probability":0.9731,"verdict":"scam"}
```

`predict` is a plain `def`, not `async def`, on purpose. A forward pass is CPU work that blocks while it runs. FastAPI runs plain `def` endpoints in a thread pool, so one slow request does not freeze the event loop for everyone else.

```text
 Flutter app ──POST /predict──► FastAPI (serve.py)
                                   │  encode() with the saved vocab
                                   │  ScamTextNet in inference_mode
                                   ▼
                           probability < 0.2  ──► "safe"     (no API cost)
                           probability > 0.9  ──► "scam"     (no API cost)
                           otherwise          ──► "check_with_llm"
                                                    │
                                                    ▼
                                        OpenAI call with an explanation
```

> **Warning:** A `.pt` file is a pickle. Load checkpoints only with `weights_only=True` (the default since PyTorch 2.6), and never load model files from strangers with `weights_only=False`, because that can run arbitrary code on your server. That is why the checkpoint here stores only tensors, dicts, strings and numbers. If a checkpoint fails to load with `weights_only=True`, change what you save rather than switching the safety off.

> **Common mistake:** Copying the tokenizer into the server and "improving" it there, for example by stripping Urdu characters or no longer replacing numbers with `<num>`. The server then produces IDs the model never saw in training, and accuracy drops with no error message. This is the same problem as different image preprocessing in section 38.19. Import `encode` from the shared module and save the vocabulary inside the checkpoint.

> **Real-world example:** In **ScamShield AI**, the Flutter app sends every message the user pastes to `/predict`. If the small network confidently says "safe" or "scam" for, say, 70% of messages, only the remaining 30% trigger an OpenAI call that writes a detailed explanation in Urdu or English. The network takes about a millisecond per message on the existing CPU server, so the API bill falls without slowing the app down. Messages that users report as wrongly classified are saved, labelled and added to `messages.csv` for the next training run.

> **Note:** This network only knows words that appear at least twice in your training data, and it cannot understand word order beyond what pooling captures. When you need more accuracy, the next step is to fine-tune a small pre-trained multilingual transformer (sections 38.19 and Chapter 43) with exactly the same split, metrics, early stopping and serving pattern. Only the model and the tokenizer change.

> **In one line:** A real project is shared preprocessing code, a padded `DataLoader`, a small model with the right loss, a training loop with validation, early stopping and a safe checkpoint, and a FastAPI endpoint that loads that checkpoint once and predicts in `inference_mode`.

## Deep learning cheat sheet

| Task | Code or rule |
|---|---|
| Pick a device | `"cuda" if torch.cuda.is_available() else "cpu"` (`"mps"` on Apple Silicon) |
| Move model and data | `model.to(device)` once; `x.to(device)` for every batch |
| Hidden activation | `nn.ReLU()` (MLPs, CNNs), `nn.GELU()` (transformers) |
| Binary classification | `Linear(..., 1)` logits + `nn.BCEWithLogitsLoss()`, float labels `(B, 1)` |
| Multi-class | `Linear(..., C)` logits + `nn.CrossEntropyLoss()`, long labels `(B,)` |
| Regression | `Linear(..., 1)`, no activation + `nn.MSELoss()` |
| Rare positive class | `BCEWithLogitsLoss(pos_weight=torch.tensor([n_neg / n_pos]))` |
| Default optimiser | `torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-2)` |
| Fine-tuning learning rate | `1e-5` to `5e-5` for transformers; train a new head first |
| Training step | `zero_grad()` → `model(x)` → `loss_fn` → `backward()` → `step()` |
| Evaluation | `model.eval()` + `with torch.no_grad():` |
| Serving | `model.eval()` + `with torch.inference_mode():` |
| Variable-length text | `collate_fn` with `pad_sequence(..., batch_first=True)` and a mask |
| Gradient clipping | `torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)` after `backward()` |
| Mixed precision | `with torch.autocast(device_type="cuda", dtype=torch.bfloat16):` |
| float16 scaling | `torch.amp.GradScaler("cuda")`: `scale(loss).backward()`, `step`, `update` |
| Big batch, small GPU | Divide the loss by `k`, call `step()` every `k` batches |
| Save weights | `torch.save(model.state_dict(), "model.pt")` |
| Load weights | `model.load_state_dict(torch.load(path, map_location="cpu", weights_only=True))` |
| Count parameters | `sum(p.numel() for p in model.parameters())` |
| Starting loss check | Cross-entropy ≈ `ln(C)`: 0.69 for 2 classes, 2.30 for 10 |
| First debugging step | Overfit one batch; loss should go close to 0 |
| Conv output size | `(input + 2*padding - kernel) / stride + 1` |
| Training memory with Adam | About 16 bytes per parameter in float32, plus activations |
| Reproducibility | Seed `random`, NumPy and `torch.manual_seed`; record versions |

## Chapter summary

- **Deep learning** stacks many layers of simple **neurons** so the model learns its own features from raw data. It wins on images, audio and text; gradient boosting often wins on small tables.
- A **neuron** computes a weighted sum plus a **bias** and applies an **activation function**. One neuron draws only a straight boundary, so it cannot learn **XOR**; **hidden layers** with non-linear activations can.
- Without activations, stacked linear layers collapse into one. **ReLU** and **GELU** are the hidden-layer defaults; **sigmoid** and **softmax** turn **logits** into probabilities. Saturating sigmoid and tanh cause **vanishing gradients**.
- A layer is a matrix multiplication; the **forward pass** runs a batch through the chain of layers. Most bugs are shape bugs, so write shapes next to your code.
- The **loss function** scores how wrong the model is with one differentiable number: **MSE** for numbers, **binary cross-entropy** for yes/no, **cross-entropy** for one-of-many. PyTorch losses take logits, not probabilities.
- **Backpropagation** uses the **chain rule** to compute the gradient of the loss for every weight in one backward pass; the **optimiser** then uses those gradients to update the weights.
- **SGD** takes plain steps, **momentum** adds velocity and **Adam/AdamW** give each weight an adaptive step. AdamW with `1e-3` is a strong default; fine-tuning needs much smaller rates.
- The **learning rate** is the most important hyperparameter. **Schedules** (warm-up, cosine, one-cycle) change it during training. A **batch** is the data for one **step**; an **epoch** is one pass over the training set.
- **He/Xavier initialisation** keeps signals at a healthy size. **Batch norm** normalises across the batch (CNNs), **layer norm** across features (transformers). **Dropout**, weight decay, augmentation and **early stopping** fight overfitting.
- **PyTorch** tensors are NumPy-like arrays that run on GPUs and track gradients. **Autograd** records the forward pass and `backward()` fills `.grad`. Gradients accumulate, so call `zero_grad()` every step.
- Models subclass **`nn.Module`**; a **`Dataset`** returns one example and a **`DataLoader`** batches, shuffles and loads in parallel. Every training step is zero_grad, forward, loss, backward, step.
- Evaluate with `model.eval()` and `torch.no_grad()`, serve with `torch.inference_mode()`, save **state dicts**, and load them with `weights_only=True`.
- **CNNs** slide small shared filters over images; **pooling** shrinks feature maps; **residual connections** make very deep networks trainable. **RNNs/LSTMs** read sequences step by step with a memory, and **transformers** replaced them because attention connects every position in parallel.
- **Embeddings** turn IDs into short learned vectors where similar items sit close together. **Transfer learning** reuses a pre-trained model and is the default for images and text.
- **GPUs** do the same maths on thousands of numbers at once; **VRAM** is usually the limit. **Mixed precision** with `torch.autocast` and **bfloat16** roughly halves memory and speeds training.
- PyTorch, Keras and JAX share the same ideas; PyTorch is the default for research and Hugging Face.
- Networks fail silently. Look at the data, beat a baseline, check the starting loss, overfit one batch, match the output, loss and labels, and change one thing at a time.
- A real project shares preprocessing between training and serving, saves only what inference needs, and serves the model from FastAPI as a cheap filter in front of an LLM.

## Key terms

| Term | Simple meaning |
|---|---|
| Neural network | A function built from many layers of simple connected units |
| Deep learning | Training neural networks with many layers |
| Neuron | Weighted sum of inputs plus a bias, passed through an activation |
| Perceptron | One neuron with a step activation and a simple learning rule |
| Weight | A learned number that says how much one input matters |
| Bias | A learned number added to shift a neuron's threshold |
| Activation function | A non-linear function applied after a layer (ReLU, GELU, sigmoid) |
| ReLU | `max(0, z)`: the default hidden-layer activation |
| GELU | A smooth ReLU-like activation used in transformers |
| Softmax | Turns a vector of logits into probabilities that sum to 1 |
| Logit | A raw, unbounded output score before sigmoid or softmax |
| Hidden layer | A layer between the input and the output |
| Multilayer perceptron (MLP) | A stack of fully connected layers with activations |
| Forward pass | Running inputs through the network to get predictions |
| Loss function | One number that says how wrong the model is |
| Cross-entropy | Loss equal to minus the log-probability of the correct class |
| Backpropagation | Using the chain rule to get the gradient for every weight |
| Vanishing gradient | Gradients shrinking to almost zero in early layers |
| Optimiser | The algorithm that turns gradients into weight updates |
| SGD | Gradient descent on small random batches |
| Momentum | Keeping a running direction so updates build speed |
| Adam / AdamW | Optimisers with an adaptive step per weight; AdamW decays weights correctly |
| Weight decay | Pulling weights slightly towards zero to reduce overfitting |
| Learning rate schedule | A plan for changing the learning rate during training |
| Warm-up | Starting with a tiny learning rate and raising it gradually |
| Batch | The group of examples used for one update |
| Step | One forward pass, backward pass and update |
| Epoch | One full pass over the training data |
| Initialisation | How weights are set before training (He, Xavier) |
| Batch normalisation | Normalising each feature across the batch |
| Layer normalisation | Normalising across the features of each example |
| Dropout | Randomly zeroing neurons during training to reduce overfitting |
| Early stopping | Stopping when validation loss stops improving and keeping the best weights |
| Tensor | A multi-dimensional array that can live on a GPU and track gradients |
| Autograd | PyTorch's automatic gradient engine |
| `nn.Module` | The PyTorch base class for layers and models |
| State dict | A dictionary of a model's parameter names and tensors |
| `Dataset` | Returns one example by index |
| `DataLoader` | Serves a dataset in shuffled, batched, parallel-loaded form |
| `collate_fn` | The function that combines single examples into one batch |
| Padding | Filler tokens that make sequences in a batch the same length |
| Mask | A True/False tensor marking which positions are real data |
| Checkpoint | A saved file of weights (and optionally training state) |
| Convolution | Sliding a small learned filter over a grid such as an image |
| Kernel / filter | The small weight grid used in a convolution |
| Feature map | The output grid that shows where a filter's pattern appears |
| Pooling | Shrinking a feature map by summarising small windows |
| Residual connection | Adding a block's input to its output: `x + F(x)` |
| Data augmentation | Making varied copies of training examples |
| RNN | A network that reads a sequence one step at a time with a hidden state |
| LSTM / GRU | RNNs with gates that help them remember longer |
| Attention | Letting each position look directly at every other position |
| Embedding | A short learned vector that represents an item such as a word |
| Transfer learning | Adapting a model pre-trained on a large data set to your task |
| Catastrophic forgetting | Destroying pre-trained knowledge by fine-tuning too aggressively |
| VRAM | The GPU's own memory |
| Mixed precision | Doing most maths in 16 bits while keeping weights in 32 bits |
| bfloat16 | A 16-bit format with float32's range and less precision |
| Gradient clipping | Capping the gradient norm before an update |
| Gradient accumulation | Adding gradients from several small batches before one step |

## Exercises

1. Change the perceptron in section 38.2 to learn the OR gate, then XOR. Record how many epochs OR needs and explain in two sentences why XOR never reaches zero errors.
2. In the NumPy XOR network (section 38.6), replace `tanh` with ReLU in the hidden layer, including the derivative in the backward pass. Compare the final loss after 5,000 epochs with 2, 4 and 16 hidden neurons.
3. Write the parameter count of `nn.Sequential(nn.Linear(784, 256), nn.ReLU(), nn.Linear(256, 10))` by hand, then check it with `sum(p.numel() for p in model.parameters())`.
4. For the single-neuron example in section 38.6, compute one more gradient descent step by hand with the updated `w` and `b`. Then check every number with PyTorch autograd as in section 38.11.
5. Run the optimiser comparison in section 38.7 with learning rates 0.05, 0.15 and 0.19 for SGD. Describe what happens to the loss and explain why the steep direction limits the rate.
6. Train the FashionMNIST MLP from section 38.15 three times with learning rates `1e-4`, `1e-3` and `1e-2`. Plot training and validation loss per epoch for each with Matplotlib and say which one you would keep.
7. Replace the MLP with the `SmallCNN` from section 38.16, add `v2.RandomHorizontalFlip()` to the training transform only, and report the test accuracy of both models in a small table.
8. Take any working training script and break it on purpose: remove `optimizer.zero_grad()`, then add a softmax before `CrossEntropyLoss`, then forget `model.eval()`. Write down the symptom of each bug, as you would see it in the training log.
9. Build the ScamShield project from section 38.23 with at least 300 labelled messages (include Roman Urdu and Urdu script). Run `overfit_one_batch` first, then a full training run, and report test precision, recall and F1.
10. Extend `evaluate` in `train.py` to try thresholds from 0.05 to 0.95 on the validation set. Choose `SAFE_BELOW` and `SCAM_ABOVE` so that at least 98% of scams are not marked "safe", and report what fraction of messages would still go to the LLM.
11. Replace the pooling in `ScamTextNet` with a bidirectional `nn.GRU` (`batch_first=True`) and use the final hidden states of both directions as the input to the head. Compare F1 and training time with the pooling model.
12. Add mixed precision to the FashionMNIST script on a Colab GPU using `torch.autocast` with bfloat16. Measure the time per epoch and the peak memory from `torch.cuda.max_memory_allocated()` with and without it.
13. Add a `/health` endpoint to `serve.py` that returns the checkpoint's `epoch` and `val_loss`, write a `pytest` test for `/predict` using FastAPI's `TestClient`, and call `/predict` from a small Flutter screen with Dio (Chapter 20).
14. Write a script that saves a full resumable checkpoint (model, optimiser, scheduler, epoch) every epoch, kill training halfway with Ctrl+C, and resume it so the final log matches an uninterrupted run as closely as possible. Explain any small differences.

## Interview questions

> **Interview:** Why does a neural network need non-linear activation functions?

A linear layer computes a matrix multiplication plus a bias, and the composition of linear functions is still linear: two stacked layers `W2(W1x)` equal one layer with weight `W2W1`. Without activations, a network of any depth can only draw straight decision boundaries, which is no more powerful than logistic regression and cannot even solve XOR. A non-linear activation such as ReLU or GELU after each hidden layer bends the function, so stacked layers can represent complex boundaries and build features on top of features. The output layer is different: regression usually has no activation, and classification outputs logits that the loss turns into probabilities with sigmoid or softmax internally.

> **Interview:** Walk me through one training step in PyTorch and what each line does.

First `optimizer.zero_grad()` clears the gradients from the previous step, because PyTorch accumulates gradients in `.grad` by default. Then `model(x)` runs the forward pass, and autograd records every operation in a computational graph. The loss function compares the outputs (logits) with the labels and returns a scalar. `loss.backward()` walks the graph in reverse with the chain rule and fills `.grad` for every parameter. Finally `optimizer.step()` updates each parameter using its gradient and the optimiser's rule, for example AdamW's adaptive step and weight decay. Around this, I call `model.train()` before training, move every batch to the model's device, often clip gradient norms before `step()`, and use autocast for mixed precision on a GPU.

> **Interview:** What is the vanishing gradient problem, and how do modern networks avoid it?

During backpropagation the gradient for an early layer is a product of many local derivatives, one per layer. If those factors are smaller than one, as with saturating sigmoid or tanh activations whose slope is at most 0.25 or 1, the product shrinks towards zero and early layers barely learn. RNNs suffer the same problem across time steps. Modern networks fight it in several ways at once: ReLU-style activations with slope 1 for positive inputs; He or Xavier initialisation to keep activations and gradients at a stable scale; batch or layer normalisation; residual connections, which give gradients a direct path through `x + F(x)`; and gated designs such as LSTMs for sequences. The opposite problem, exploding gradients, is handled with gradient clipping and a sensible learning rate.

> **Interview:** Compare SGD, SGD with momentum, Adam and AdamW. Which would you pick?

SGD moves every weight by the learning rate times its gradient on a mini-batch, which is simple but slow on badly scaled loss surfaces. Momentum keeps a running average of gradients, so oscillations cancel and consistent directions speed up; with a good schedule it is still strong for long CNN training runs. Adam keeps running averages of both the gradient and the squared gradient for each weight and divides one by the square root of the other, which gives each weight its own adaptive step and works well with little tuning. AdamW is Adam with weight decay applied directly to the weights instead of mixed into the gradient, which regularises correctly. I would start with AdamW, a learning rate around `1e-3` when training from scratch or `2e-5` to `5e-5` when fine-tuning a transformer, plus warm-up and cosine decay, and only change it with evidence.

> **Interview:** What is the difference between batch normalisation and layer normalisation, and why do transformers use layer norm?

Both normalise activations to zero mean and unit variance and then apply a learned scale and shift. Batch norm computes the statistics for each feature across the examples in the batch, so it depends on the batch size and behaves differently in training (batch statistics) and evaluation (running averages). Layer norm computes the statistics across the features of each single example, so it is independent of batch size and identical in training and inference. Transformers process variable-length sequences, often with small batches or one token at a time during generation, where batch statistics would be noisy or meaningless, so layer norm (or its simpler variant RMSNorm) fits much better. Batch norm remains common in CNNs trained with reasonably large batches.

> **Interview:** How do you detect overfitting in a neural network, and what do you do about it?

I plot training and validation loss per epoch. If training loss keeps falling while validation loss flattens and then rises, the model is memorising the training set; a large gap between training and validation metrics shows the same thing. Before treating it as overfitting I check for leakage, such as duplicates across splits or a vocabulary built on all the data. The fixes, roughly in order: more or more varied data, including augmentation that keeps labels true; early stopping with the best checkpoint saved; weight decay and dropout; a smaller model; and transfer learning from a pre-trained model so fewer weights must be learned from scratch. The test set is used only once at the end, so that the final number is honest.

> **Interview:** What is the difference between `model.eval()`, `torch.no_grad()` and `torch.inference_mode()`?

`model.eval()` changes the behaviour of certain layers: dropout stops dropping units and batch norm uses its stored running statistics instead of the current batch. It does not affect gradient tracking. `torch.no_grad()` is a context manager that stops autograd from recording operations, which saves memory and time during evaluation. `torch.inference_mode()` does the same with extra optimisations, but tensors created inside it can never be used in autograd later, so it suits pure serving code. For validation I use `model.eval()` with `no_grad()`, and for a FastAPI endpoint I use `model.eval()` once at start-up and `inference_mode()` around each forward pass. Forgetting `eval()` is a classic cause of noisy, worse-than-validation predictions in production.

> **Interview:** Your training loss suddenly becomes NaN. How do you debug it?

First I find the step where it happened by checking `torch.isfinite(loss)` every step and logging the gradient norm, which often spikes just before. The common causes are a learning rate that is too high, exploding gradients, bad input data such as NaN values or huge unscaled features, a custom loss that takes `log(0)` or divides by zero, and float16 overflow. The fixes follow from the cause: lower the learning rate or add warm-up, clip gradient norms to about 1.0, check and normalise the inputs, use built-in fused losses such as `BCEWithLogitsLoss` instead of a sigmoid plus log, and use bfloat16 or a `GradScaler` with float16. For a hard case, `torch.autograd.set_detect_anomaly(True)` reports the operation that produced the NaN, at the cost of much slower training. Then I restart from the last good checkpoint rather than continuing with corrupted weights.

> **Interview:** When would you train a small custom neural network instead of calling an LLM API?

I would train a small model when the task is narrow and well defined, such as classifying messages as scam or safe, when I have or can collect a few thousand labelled examples, and when latency, cost, privacy or offline use matter. A small network or a fine-tuned small transformer can answer in milliseconds on a CPU for almost no cost per request and can run on-device or inside our own infrastructure without sending user data to a third party. An LLM API is better when the task is open-ended, needs reasoning or generated explanations, changes often, or has little labelled data. In practice the strongest design often combines them, as in ScamShield AI: the small model handles confident cases and routes uncertain ones to the LLM, with thresholds chosen on a validation set and both paths measured against the same labelled test set.
