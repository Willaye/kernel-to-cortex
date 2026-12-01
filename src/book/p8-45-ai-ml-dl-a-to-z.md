# Chapter 45: AI, ML and Deep Learning from A to Z

Part VII taught you the core of modern AI in depth: the maths, the machine learning workflow, neural networks in PyTorch, transformers, LLM APIs, RAG, agents and fine-tuning. That is enough to build ScamShield AI. It is not the whole field. A client may ask you to group riders' pickup points into hotspots, forecast tomorrow's orders, recommend products, read prices from a photo of a medicine box, or train a game bot. Each of those has a standard technique, and each technique has a name you will hear in interviews.

This chapter is a map. It walks through the field in order, from classic supervised algorithms to reinforcement learning and LLM frameworks. For every topic you get four things: what it is, when to use it, a short runnable example and a pointer to the full chapter if one exists. Topics that Part VII already covers in depth get a short reminder and a pointer. Topics it does not cover, such as gradient boosting with categorical data, DBSCAN, UMAP, recommenders, GANs, diffusion models, graph neural networks, YOLO and Q-learning, get new depth here.

The goal is not to make you an expert in all of them. The goal is that when a problem arrives, you know its name, the usual first tool, the common traps, and where to read next. The chapter ends with a "which technique for which problem" table and a small ML service for a food delivery app that combines two techniques behind FastAPI.

**What you will learn in this chapter**

- How the main families of AI fit together, and how to choose between rules, classic ML, deep learning and LLMs
- The classic supervised algorithms side by side, and gradient boosting with XGBoost, LightGBM and CatBoost
- Unsupervised learning beyond k-means: DBSCAN, hierarchical clustering, t-SNE, UMAP and anomaly detection
- Recommender systems: collaborative filtering, matrix factorisation, content-based and embedding-based
- Time-series forecasting with lag features and honest time-based validation
- Neural network families: MLP, CNN, RNN, transformer, autoencoder, GAN, diffusion model and graph neural network
- Computer vision with OpenCV and Ultralytics YOLO, segmentation and OCR
- Speech and audio: waveforms, spectrograms and speech-to-text
- Reinforcement learning: Q-learning and policy gradients with Gymnasium, and the link to RLHF
- Keras 3 next to PyTorch, and LangChain, LlamaIndex and LangGraph in working code
- Multimodal models, AI ethics in practice, and a decision table for picking a technique

> **Analogy:** Think of the field as a **hospital**. There is a general physician (logistic regression, gradient boosting) who handles most everyday cases well and quickly. There are specialists: the eye doctor (computer vision), the ear doctor (audio), the language therapist (LLMs), the physiotherapist who teaches by practice (reinforcement learning). A good hospital does not send every patient to the most expensive specialist. It starts with triage: what is the problem, what data do we have, how serious is a mistake? This chapter is your triage desk. We will come back to the hospital through the chapter.

## 45.1 How to use this map

### The big picture

Every technique in this chapter answers one of a few questions about data. Is there a label to predict? Is there structure to find? Is there an action to choose? Is there new content to create? The diagram below sorts the families by those questions.

```text
                         AI techniques
                               │
     ┌───────────────┬─────────┴─────────┬────────────────┐
     ▼               ▼                   ▼                ▼
 Predict a label  Find structure    Choose actions    Create content
 (supervised)     (unsupervised)    (reinforcement)   (generative)
     │               │                   │                │
 regression       clustering         Q-learning        LLMs
 classification   dim. reduction     policy gradient   GANs
 forecasting      anomaly detection  RLHF              diffusion
 ranking          recommenders*                        autoencoders
     │               │                   │                │
     └───────────────┴─────────┬─────────┴────────────────┘
                               ▼
        Data type decides the model family:
        table   -> gradient boosting, linear models
        image   -> CNN, vision transformer, YOLO
        text    -> transformer, LLM, embeddings
        audio   -> spectrogram + CNN or transformer
        graph   -> graph neural network
        series  -> lag features + boosting, or sequence models

 * recommenders mix supervised and unsupervised ideas
```

Read it in two steps. First pick the question (the top row). Then let the data type pick the family (the bottom box). A fraud check on a table of payments is "predict a label" on "table" data, so gradient boosting is the first thing to try. A photo of a medicine box is "predict a label" or "find objects" on "image" data, so a CNN or YOLO comes first.

### Rules, classic ML, deep learning or an LLM?

Before any model, ask whether you need one. Chapter 36 (section 36.1) explains the definitions. In practice the choice looks like this:

| Approach | Use it when | Cost to build | Cost to run |
|---|---|---|---|
| Hand-written rules | The logic is known, stable and short | Low | Almost zero |
| Classic ML (trees, linear models) | Tabular data, labels exist, thousands of rows | Low to medium | Very low |
| Deep learning | Images, audio, text or huge data | Medium to high | Medium |
| LLM via API | Language tasks, few labels, need it this week | Low | Per call, can grow |

> **From the past:** In May 1997 IBM's chess computer **Deep Blue** beat the world champion **Garry Kasparov** in a six-game match in New York, winning 3.5 to 2.5. It was the first time a reigning world champion lost a match to a computer under normal tournament time controls. Deep Blue did not learn chess by itself. It used custom chips to search a huge number of positions per second, and an evaluation function that its team tuned by hand with help from grandmasters. The lesson for you is that a well-defined problem with fixed rules can be won by search plus hand-made knowledge, but that knowledge does not transfer: Deep Blue could not play any other game. The learning methods later in this chapter trade that hand-made knowledge for data.

> **Difference:** **rules vs a model.** A rule is logic you write: "block a transfer over Rs 500,000 from a phone that is one day old". A model is logic learned from examples. Rules are easy to explain and change, but they miss patterns you did not think of. Models find those patterns, but need labelled data and monitoring. Most production systems use both: rules for hard limits that the law or the business sets, and a model for the grey area.

### One environment for the whole chapter

Every Python example in this chapter runs on a normal laptop CPU. Make one project with a virtual environment (Chapter 36, section 36.6) and install the libraries as you reach each section.

```bash
mkdir ml-a-to-z && cd ml-a-to-z
python3 -m venv .venv
source .venv/bin/activate

pip install numpy pandas scikit-learn          # sections 45.2 to 45.8
pip install xgboost lightgbm catboost umap-learn
pip install torch                              # sections 45.10 to 45.13, 45.16
pip install opencv-python ultralytics          # section 45.14
pip install gymnasium                          # section 45.16
pip install keras                              # section 45.17
pip install langchain langchain-openai langgraph llama-index  # section 45.18
```

> **In one line:** Pick the question first (predict, find structure, act or create), then let the data type pick the model family, and only then pick a library.

## 45.2 Supervised learning: the classic algorithms side by side

**Supervised learning** means learning from examples that have the right answer attached: a message and its label "scam" or "safe", a house and its price. Chapter 37 teaches the workflow, the metrics and most of these algorithms in depth (sections 37.8 to 37.12). This section puts them side by side so you can compare them in one run.

### The algorithms in one table

| Algorithm | Idea in one sentence | Good at | Weak at | Full detail |
|---|---|---|---|---|
| Linear regression | Fit a straight line (or plane) to numbers | Fast, explainable baseline | Curved relations | 37.8 |
| Logistic regression | Linear score passed through a sigmoid to get a probability | Text with TF-IDF, baselines | Feature interactions | 37.10 |
| k-NN | Copy the label of the k closest examples | Tiny data, simple shapes | Large data, many features | 37.12 |
| Naive Bayes | Bayes' rule, assuming features are independent | Spam and short text, very fast | Correlated features | 37.12 |
| Decision tree | A flowchart of yes/no questions | Explaining decisions | Overfits alone | 37.12 |
| Random forest | Many trees on random samples, then a vote | Strong default for tables | Large model files | 37.12 |
| Gradient boosting | Trees added one by one, each fixing the last errors | Best accuracy on tables | Needs tuning | 45.3 |
| SVM | The widest boundary between classes, curved by a kernel | Medium data, many features | Big data, probabilities | 37.12 |

### Running all of them on the same data

The script below compares seven classifiers on scikit-learn's built-in breast cancer dataset (569 tumours, 30 measurements each, label "malignant" or "benign"). It uses 5-fold cross-validation (Chapter 37, section 37.14), so each score is an average over five different train/test splits.

```python
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.naive_bayes import GaussianNB
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.svm import SVC

X, y = load_breast_cancer(return_X_y=True)  # 569 tumours, 30 numeric features

models = {
    # Distance- and margin-based models need scaled features, so they get a pipeline
    "logistic regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)),
    "k-NN (k=5)": make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5)),
    "Gaussian Naive Bayes": GaussianNB(),
    "decision tree": DecisionTreeClassifier(max_depth=4, random_state=0),
    "random forest": RandomForestClassifier(n_estimators=300, random_state=0),
    "gradient boosting": HistGradientBoostingClassifier(random_state=0),
    "SVM (RBF kernel)": make_pipeline(StandardScaler(), SVC(kernel="rbf", C=1.0)),
}

for name, model in models.items():
    scores = cross_val_score(model, X, y, cv=5, scoring="f1")  # 5-fold cross-validation
    print(f"{name:<22} F1 = {scores.mean():.3f} ± {scores.std():.3f}")
```

```text
logistic regression    F1 = 0.985 ± 0.005
k-NN (k=5)             F1 = 0.972 ± 0.007
Gaussian Naive Bayes   F1 = 0.952 ± 0.012
decision tree          F1 = 0.933 ± 0.016
random forest          F1 = 0.971 ± 0.017
gradient boosting      F1 = 0.972 ± 0.014
SVM (RBF kernel)       F1 = 0.979 ± 0.012
```

Two lessons hide in these numbers. First, the simplest model, logistic regression, wins here. This dataset is small and its classes are almost separable by a straight boundary, so extra flexibility buys nothing. Second, the "±" values overlap for most models. A difference of 0.01 in F1 on 569 rows is noise, not a real ranking. On a bigger, messier table with interactions between features, the order usually changes and gradient boosting moves to the top.

> **Common mistake:** Choosing a model because it "is the best algorithm". There is no best algorithm for all data. This is sometimes called the "no free lunch" idea. Always run two or three candidates, including a simple baseline, under the same cross-validation, and look at the spread, not only the mean.

> **Difference:** **bagging vs boosting.** Both combine many decision trees. **Bagging** (random forest) trains trees independently on random samples and averages them, which mainly reduces variance. **Boosting** trains trees one after another, and each new tree focuses on the errors of the trees before it, which mainly reduces bias. Bagging is harder to get wrong. Boosting usually reaches higher accuracy but can overfit if you add too many trees with a high learning rate.

> **In one line:** For tables, try a linear model and a tree ensemble under the same cross-validation, and treat small score gaps as ties.

## 45.3 Gradient boosting: XGBoost, LightGBM and CatBoost

### What it is

**Gradient boosting** builds a model as a sum of small decision trees. The first tree makes a rough guess. The second tree is trained to predict the errors of the first. The third predicts the errors that remain, and so on. Each tree's output is multiplied by a small **learning rate** before it is added, so the model improves in small, careful steps. The word "gradient" comes from the maths: each new tree follows the gradient of the loss, which is the same downhill idea as gradient descent (Chapter 36, section 36.13).

```text
 prediction = tree_1(x) + 0.05*tree_2(x) + 0.05*tree_3(x) + ... (300 trees)
                 │              │                │
              rough guess   fixes errors    fixes what is
                            of tree 1       still wrong
```

Chapter 37 (section 37.12) introduced XGBoost on the ScamShield features. This section compares the three main libraries and shows the feature that sets CatBoost apart: categorical columns.

> **The problem it solved:** Before about 2014, the best models for tabular data were random forests and carefully tuned logistic regression. Gradient boosting was known from the statistics work of **Jerome Friedman** around 2000, but the implementations were slow on large data. **Tianqi Chen** released **XGBoost** in 2014, with regularisation, fast parallel tree building and good handling of missing values, and it became the most common winner of tabular competitions on Kaggle. Microsoft released **LightGBM** in 2016, which grows trees leaf by leaf and bins feature values into histograms to train much faster. Yandex released **CatBoost** in 2017, built to handle text categories such as city names without manual encoding.

### The three libraries compared

| | XGBoost | LightGBM | CatBoost |
|---|---|---|---|
| Created by | Tianqi Chen, then the DMLC community | Microsoft | Yandex |
| Tree growth | Level by level (default) | Leaf by leaf | Symmetric (same split per level) |
| Categorical columns | Supported with `enable_categorical=True` | Supported with pandas `category` dtype | Native, raw strings allowed |
| Strength | Mature, everywhere, many deploy options | Fastest on large data | Good results with little tuning |
| Watch out for | More tuning needed | Overfits small data with deep leaves | Slower training than LightGBM |

### Fraud scoring on a payments table

Imagine a mobile wallet like JazzCash. Each transaction has an amount, the hour, the channel (app, USSD code or a shop agent), the city and whether the phone is new for this account. The script below makes 20,000 synthetic transactions with a hidden fraud rule, then trains all three libraries.

```python
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score
from catboost import CatBoostClassifier
from lightgbm import LGBMClassifier
from xgboost import XGBClassifier

rng = np.random.default_rng(42)
n = 20_000
df = pd.DataFrame({
    "amount": rng.lognormal(mean=7, sigma=1.2, size=n).round(0),   # rupees
    "hour": rng.integers(0, 24, size=n),
    "channel": rng.choice(["app", "ussd", "agent"], size=n, p=[0.7, 0.2, 0.1]),
    "city": rng.choice(["Lahore", "Karachi", "Islamabad", "Multan", "Quetta"], size=n),
    "new_device": rng.random(n) < 0.08,
})
# Hidden rule for "fraud": large night transfers from a new device, mostly via app
risk = (
    0.9 * df["new_device"]
    + 0.6 * (df["hour"] < 5)
    + 0.5 * (df["amount"] > 5_000)
    + 0.4 * (df["channel"] == "app")
)
df["is_fraud"] = (rng.random(n) < 1 / (1 + np.exp(-(risk * 3 - 5)))).astype(int)
print("fraud rate:", round(df["is_fraud"].mean(), 3))

cat_cols = ["channel", "city"]
X = df.drop(columns="is_fraud")
y = df["is_fraud"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, stratify=y, random_state=0
)

# CatBoost: pass raw strings and tell it which columns are categorical
cb = CatBoostClassifier(iterations=300, depth=6, verbose=0, random_seed=0)
cb.fit(X_train, y_train, cat_features=cat_cols)

# LightGBM and XGBoost: convert strings to the pandas "category" dtype first
Xc_train, Xc_test = X_train.copy(), X_test.copy()
for c in cat_cols:
    Xc_train[c] = Xc_train[c].astype("category")
    # Use the training categories for the test set, so codes mean the same thing
    Xc_test[c] = pd.Categorical(Xc_test[c], categories=Xc_train[c].cat.categories)

lgb = LGBMClassifier(n_estimators=300, learning_rate=0.05, verbose=-1, random_state=0)
lgb.fit(Xc_train, y_train)

xgb = XGBClassifier(n_estimators=300, learning_rate=0.05, max_depth=6,
                    tree_method="hist", enable_categorical=True, random_state=0)
xgb.fit(Xc_train, y_train)

for name, model, data in [("CatBoost", cb, X_test), ("LightGBM", lgb, Xc_test),
                          ("XGBoost", xgb, Xc_test)]:
    proba = model.predict_proba(data)[:, 1]
    print(f"{name:<9} ROC-AUC = {roc_auc_score(y_test, proba):.3f}")
```

```text
fraud rate: 0.064
CatBoost  ROC-AUC = 0.818
LightGBM  ROC-AUC = 0.810
XGBoost   ROC-AUC = 0.815
```

The three scores are within 0.01 of each other. That is the normal result: on most tables the three libraries end up close, and the choice depends on speed, deployment and how much tuning time you have. The ceiling here is set by the noise in the hidden rule, not by the library.

### How CatBoost handles categories

One-hot encoding (Chapter 37, section 37.6) turns a "city" column with 500 values into 500 columns, most of them zero. **Target encoding** replaces each city with the average fraud rate of that city, which is compact but leaks the label: a row's own answer is inside its encoding. CatBoost uses **ordered target statistics**. It puts the rows in a random order and encodes each row using only the rows before it, so a row never sees its own label. You get the compactness of target encoding without the leak.

> **Difference:** **one-hot encoding vs target encoding vs CatBoost's ordered encoding.** One-hot makes one 0/1 column per category; it is safe but explodes with many categories. Plain target encoding replaces a category with the mean label; it is compact but leaks the answer unless you compute it out of fold. CatBoost's ordered encoding is target encoding computed only from earlier rows in a random order, which removes the leak automatically. Use one-hot for a handful of values, CatBoost or out-of-fold target encoding for hundreds.

> **Common mistake:** Tuning `n_estimators` by watching the test score. That leaks the test set into your choices. Use a separate validation set with early stopping instead. In CatBoost pass `eval_set=(X_val, y_val)` and `early_stopping_rounds=50` to `fit`. LightGBM and XGBoost have the same idea through `eval_set` plus an early-stopping callback or parameter. Keep the test set for one final check.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could score every transfer with a gradient-boosted model in a few milliseconds. Features would come from the transaction (amount, hour, channel) and from the account's history (transfers in the last hour, days since the phone changed, how often this receiver appears). The score would not block money on its own. Scores above a high threshold would ask for an extra PIN or a call from the risk team, and a hard rule would still cap new-device transfers. Labels come back weeks later from chargebacks and complaints, so the team would retrain monthly and watch for drift (Chapter 43, section 43.11).

> **In one line:** Gradient boosting adds small trees that each fix the last errors; on tables, XGBoost, LightGBM and CatBoost are the first models to try.

## 45.4 Clustering beyond k-means: DBSCAN and hierarchical clustering

**Clustering** groups rows that are similar without any labels. Chapter 37 (section 37.17) covers **k-means**, which places k centres and assigns every point to the nearest one. k-means is fast, but it assumes round, similar-sized clusters, it needs you to choose k, and it forces every point into some cluster, including obvious outliers.

### DBSCAN: clusters as dense areas

**DBSCAN** (Density-Based Spatial Clustering of Applications with Noise) defines a cluster as an area where points are packed closely. It has two settings:

- `eps`: how close two points must be to count as neighbours
- `min_samples`: how many neighbours a point needs to be a **core point**

Core points that are within `eps` of each other join the same cluster. Points near a core point join its cluster as **border points**. Everything else is **noise** and gets the label `-1`. You never choose the number of clusters.

> **The problem it solved:** In 1996 **Martin Ester, Hans-Peter Kriegel, Jörg Sander and Xiaowei Xu** published DBSCAN for spatial databases, such as maps of points. Methods like k-means could not find clusters with odd shapes, such as a river or a road, and they had no idea of noise. DBSCAN found clusters of any shape and left isolated points out, using only a notion of "dense enough".

### Hierarchical clustering

**Agglomerative (hierarchical) clustering** starts with every point as its own cluster and repeatedly merges the two closest clusters until one is left. The full history of merges is a tree called a **dendrogram**. You cut the tree at a height to get as many clusters as you want. The **linkage** decides what "closest clusters" means: `single` uses the closest pair of points (finds long chains), `complete` the farthest pair, `average` the mean distance and `ward` the merge that adds the least variance (gives compact clusters, similar to k-means).

### Comparing them on curved data

The "two moons" dataset has two interlocking half-circles. The **adjusted Rand index** (ARI) compares found clusters with the true groups: 1.0 is a perfect match, 0 is no better than chance.

```python
from sklearn.datasets import make_moons
from sklearn.cluster import KMeans, DBSCAN, AgglomerativeClustering
from sklearn.metrics import adjusted_rand_score
from sklearn.preprocessing import StandardScaler

X, true_labels = make_moons(n_samples=500, noise=0.06, random_state=0)
X = StandardScaler().fit_transform(X)   # DBSCAN's eps is a distance, so scale first

kmeans = KMeans(n_clusters=2, n_init=10, random_state=0).fit_predict(X)
dbscan = DBSCAN(eps=0.3, min_samples=5).fit_predict(X)
single = AgglomerativeClustering(n_clusters=2, linkage="single").fit_predict(X)

for name, labels in [("k-means", kmeans), ("DBSCAN", dbscan), ("agglomerative", single)]:
    print(f"{name:<14} ARI = {adjusted_rand_score(true_labels, labels):.2f}")
```

```text
k-means        ARI = 0.47
DBSCAN         ARI = 1.00
agglomerative  ARI = 1.00
```

k-means cuts each moon in half with a straight line, because it only knows "nearest centre". DBSCAN and single-linkage clustering follow the curve.

### Pickup hotspots with real distances

For map points, use the **haversine** distance, the distance along the surface of the Earth. scikit-learn's haversine metric expects latitude and longitude in radians and returns distances in radians, so divide metres by the Earth's radius.

```python
import numpy as np
from sklearn.cluster import DBSCAN

rng = np.random.default_rng(1)
# Fake pickup points (lat, lon) in Lahore: two busy areas plus scattered pickups
mall = rng.normal([31.5204, 74.3587], 0.0015, size=(120, 2))
station = rng.normal([31.5770, 74.3080], 0.0015, size=(80, 2))
scattered = rng.uniform([31.45, 74.25], [31.60, 74.40], size=(60, 2))
points = np.vstack([mall, station, scattered])

EARTH_RADIUS_M = 6_371_000
eps_m = 250                                   # neighbours within 250 metres
db = DBSCAN(eps=eps_m / EARTH_RADIUS_M,       # haversine works in radians
            min_samples=15, metric="haversine", algorithm="ball_tree")
labels = db.fit_predict(np.radians(points))

for label in sorted(set(labels) - {-1}):
    members = points[labels == label]
    lat, lon = members.mean(axis=0)
    print(f"hotspot {label}: {len(members)} pickups near ({lat:.4f}, {lon:.4f})")
print("noise points:", int((labels == -1).sum()))
```

```text
hotspot 0: 120 pickups near (31.5202, 74.3586)
hotspot 1: 79 pickups near (31.5768, 74.3080)
noise points: 61
```

DBSCAN found both busy areas and labelled the 60 scattered pickups (plus one stray from the station group) as noise, without being told how many hotspots exist.

> **Real-world example:** A ride-hailing app like **Careem** could run DBSCAN every evening on the day's pickup points to find hotspots: a mall entrance, a hospital gate, a railway station. Each hotspot could become a suggested pickup point in the app, a place to send idle captains before the evening rush, or an area for surge pricing checks. Noise points are ordinary home pickups and are simply ignored. The same code works for NOX: clusters of GPS points where a tracked vehicle stops often are its usual parking places.

> **Difference:** **k-means vs DBSCAN.** k-means needs k, assumes round clusters of similar size and assigns every point. DBSCAN needs a distance `eps` and a density `min_samples`, finds clusters of any shape and marks outliers as noise. Use k-means for segmenting customers into a fixed number of groups. Use DBSCAN for map points and any data where noise is real and the number of groups is unknown. DBSCAN struggles when clusters have very different densities; **HDBSCAN** (in scikit-learn as `sklearn.cluster.HDBSCAN`) handles that case.

> **In one line:** DBSCAN finds dense areas of any shape and labels the rest as noise, so it fits map data far better than k-means.

## 45.5 Seeing high-dimensional data: PCA, t-SNE and UMAP

You cannot look at a table with 64 columns. **Dimensionality reduction** squeezes many columns into two or three so you can plot them, or into a few dozen so a model trains faster. Chapter 37 (section 37.17) covers **PCA**, which finds the straight directions along which the data varies most. PCA is linear: it can rotate and stretch the data, but it cannot unfold a curved shape.

**t-SNE** (t-distributed Stochastic Neighbour Embedding) and **UMAP** (Uniform Manifold Approximation and Projection) are non-linear. Both try to keep each point's close neighbours close on the 2-D map. They are built for **visualisation**: they show you whether groups exist, whether labels look clean and where odd points sit.

> **The problem it solved:** PCA plots of images, word vectors or customer data often looked like one big blob, even when clear groups existed, because the groups were separated along curved surfaces. In 2008 **Laurens van der Maaten and Geoffrey Hinton** published t-SNE, which produced maps where those groups finally appeared as separate islands. t-SNE was slow on large data, and in 2018 **Leland McInnes, John Healy and James Melville** published UMAP, which gave similar maps much faster and kept more of the large-scale layout.

The script below reduces scikit-learn's digits dataset (1,797 handwritten digits, 8×8 pixels, so 64 features) to two numbers with each method. To give each map a score, it trains a k-NN classifier on the two numbers only. A high score means digits of the same class sit together on the map.

```python
from sklearn.datasets import load_digits
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
from sklearn.model_selection import cross_val_score
from sklearn.neighbors import KNeighborsClassifier
import umap  # pip install umap-learn

X, y = load_digits(return_X_y=True)          # 1,797 images of 8x8 pixels = 64 features
print("original shape:", X.shape)

embeddings = {
    "PCA": PCA(n_components=2, random_state=0).fit_transform(X),
    "t-SNE": TSNE(n_components=2, perplexity=30, random_state=0).fit_transform(X),
    "UMAP": umap.UMAP(n_components=2, n_neighbors=15, min_dist=0.1,
                      random_state=0).fit_transform(X),
}

# How well do the 2-D maps keep digits apart? Score a k-NN on the 2 numbers only.
for name, emb in embeddings.items():
    acc = cross_val_score(KNeighborsClassifier(5), emb, y, cv=5).mean()
    print(f"{name:<6} 2-D shape {emb.shape}, k-NN accuracy on the map = {acc:.2f}")
```

```text
original shape: (1797, 64)
PCA    2-D shape (1797, 2), k-NN accuracy on the map = 0.60
t-SNE  2-D shape (1797, 2), k-NN accuracy on the map = 0.98
UMAP   2-D shape (1797, 2), k-NN accuracy on the map = 0.98
```

PCA's two directions mix several digits together. t-SNE and UMAP separate them almost perfectly. To see it, plot `emb[:, 0]` against `emb[:, 1]` with Matplotlib, coloured by `y` (Chapter 44 covers plotting). This score is only a rough check: t-SNE and UMAP saw all the rows while building the map, so it is not a fair model evaluation.

> **Difference:** **PCA vs t-SNE vs UMAP.** PCA is linear, fast, repeatable and can transform new rows with `transform`, so it is fine as a step inside a model pipeline. t-SNE keeps local neighbourhoods very well but is slow, changes with the random seed, and has no `transform` for new rows in scikit-learn. UMAP keeps local neighbourhoods and more of the global layout, is faster, and does support `transform` on new data. Use PCA to compress features for a model; use UMAP (or t-SNE) to look at data.

> **Common mistake:** Reading distances and sizes on a t-SNE or UMAP map literally. Two islands that are far apart are not necessarily "more different" than two that are close, and a big island is not necessarily a big group in the original space. These maps keep neighbours, not distances. Use them to spot groups and mislabelled points, never as evidence of how similar two groups are.

> **In one line:** PCA compresses data along straight directions; t-SNE and UMAP draw 2-D maps that keep neighbours together, for looking, not measuring.

## 45.6 Anomaly detection

**Anomaly detection** finds rows that do not look like the rest: a strange login, a sensor reading out of range, a transfer at 3 a.m. that is twenty times larger than usual. Often you have no labels at all, or only a handful, because the strange events are rare and new kinds keep appearing.

The main approaches:

| Approach | Idea | Tool |
|---|---|---|
| Statistical | Flag values far from the mean (z-score) or outside quartile fences | pandas, NumPy |
| Isolation Forest | Random splits isolate odd points in fewer steps | `sklearn.ensemble.IsolationForest` |
| Local Outlier Factor | A point in a much sparser area than its neighbours is odd | `sklearn.neighbors.LocalOutlierFactor` |
| Density clustering | DBSCAN noise points are anomalies | `sklearn.cluster.DBSCAN` |
| Reconstruction | A model trained on normal data rebuilds odd data badly | autoencoder (section 45.10) |
| Supervised | If you have enough labelled fraud, train a classifier | gradient boosting (45.3) |

> **The problem it solved:** Distance-based outlier methods had to compare every point with many others, which was slow on large data, and they first modelled what "normal" looks like. In 2008 **Fei Tony Liu, Kai Ming Ting and Zhi-Hua Zhou** published **Isolation Forest** with the opposite idea: do not model normal points, just isolate each point with random cuts. Odd points sit alone, so a few random cuts are enough to separate them. Normal points sit in crowds and need many cuts.

```python
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.neighbors import LocalOutlierFactor

rng = np.random.default_rng(7)
# Normal wallet top-ups: amount in rupees, hour of day
normal = np.column_stack([rng.normal(2_000, 600, 1_000), rng.normal(14, 3, 1_000)])
# A few strange ones: very large amounts at 3 a.m.
odd = np.array([[48_000, 3], [52_000, 2], [45_000, 4], [60_000, 3]])
X = np.vstack([normal, odd])                  # rows 1000-1003 are the odd ones

iso = IsolationForest(n_estimators=200, contamination=0.005, random_state=0)
iso_flags = iso.fit_predict(X)                 # -1 = anomaly, 1 = normal
lof_flags = LocalOutlierFactor(n_neighbors=20, contamination=0.005).fit_predict(X)

print("IsolationForest flagged rows:", np.where(iso_flags == -1)[0].tolist())
print("LOF flagged rows:            ", np.where(lof_flags == -1)[0].tolist())
print("scores of the odd rows:", iso.score_samples(odd).round(2).tolist())
```

```text
IsolationForest flagged rows: [271, 758, 1000, 1001, 1002, 1003]
LOF flagged rows:             [250, 495, 1000, 1001, 1002, 1003]
scores of the odd rows: [-0.81, -0.82, -0.8, -0.82]
```

Both methods caught all four odd rows. Each also flagged two normal rows. That is not a bug: `contamination=0.005` tells the model that about 0.5% of 1,004 rows (about five) are anomalies, so it flags that many. In production you would skip `contamination`, use `score_samples` and pick a threshold from how many alerts your team can review per day.

> **In one line:** Anomaly detection scores how unusual each row is without labels; Isolation Forest is the fast first try for tables.

## 45.7 Recommender systems

A **recommender system** picks items a user is likely to want: products, restaurants, songs, courses. It is one of the most common ML features in apps, and it mixes ideas from the whole chapter.

| Family | Idea | Needs | Weak spot |
|---|---|---|---|
| Popularity | Show what most people buy | Nothing personal | Same list for everyone |
| Content-based | Recommend items similar to ones the user liked, by their features | Item descriptions | Never surprises the user |
| Collaborative filtering | Users who behaved alike will like the same items | Interaction history | New users and new items |
| Matrix factorisation | Learn a small "taste vector" per user and item | Interaction history | Same cold-start problem |
| Embeddings / two-tower | Neural networks embed users and items in one space, search by similarity | Lots of data | More engineering |
| Hybrid | Combine the above, then re-rank with business rules | All of the above | Complexity |

### Item-item collaborative filtering

**Collaborative filtering** uses only who-did-what data. In the **item-item** form, two items are similar if the same people bought them. To recommend for a user, add up the similarity of each candidate item to the items they already own.

> **From the past:** In January 2003 three Amazon engineers, **Greg Linden, Brent Smith and Jeremy York**, published a paper in IEEE Internet Computing called "Amazon.com Recommendations: Item-to-Item Collaborative Filtering". Comparing each customer with millions of other customers was too slow to do on every page view. Their approach compared items instead: it computed offline, for each product, which other products were bought by the same customers, and stored that table. At request time the site only had to look up the items in the customer's history and merge their lists, which was fast enough for every page. The lesson that still holds is to do the heavy similarity work offline and keep the online step a cheap lookup.

```python
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity

# Who bought what (1 = bought) in a small online store
purchases = pd.DataFrame(
    [[1, 1, 0, 0, 1, 0],
     [1, 1, 1, 0, 0, 0],
     [0, 1, 1, 0, 0, 1],
     [0, 0, 0, 1, 1, 1],
     [1, 0, 0, 1, 1, 0]],
    index=["ayesha", "bilal", "sana", "omar", "hina"],
    columns=["phone", "phone case", "charger", "kettle", "earbuds", "power bank"],
)

# Item-item similarity: two items are similar if the same people bought them
item_sim = pd.DataFrame(cosine_similarity(purchases.T.values),
                        index=purchases.columns, columns=purchases.columns)
print(item_sim.loc["phone"].drop("phone").sort_values(ascending=False).round(2))

def recommend(user: str, k: int = 2) -> list[str]:
    owned = purchases.loc[user]
    scores = item_sim[owned[owned == 1].index].sum(axis=1)  # add up similarity to owned items
    scores = scores[owned == 0]                             # never recommend what they own
    return scores.sort_values(ascending=False).head(k).index.tolist()

print("for sana:", recommend("sana"))
```

```text
phone case    0.67
earbuds       0.67
charger       0.41
kettle        0.41
power bank    0.00
Name: phone, dtype: float64
for sana: ['phone', 'earbuds']
```

Sana owns a phone case, a charger and a power bank, so the phone itself is the strongest suggestion. Cosine similarity is the same measure you used for embeddings (Chapter 36, section 36.9).

### Matrix factorisation

With star ratings, **matrix factorisation** learns a short vector for each user and each item so that their dot product is close to the known ratings. The unknown cells are then filled in by the same dot product. This is the method that became famous during the Netflix Prize (Chapter 37, section 37.12). Here it is in plain NumPy with gradient descent:

```python
import numpy as np

# Ratings 1-5 for 4 users x 5 restaurants. 0 means "not rated yet".
R = np.array([
    [5, 4, 0, 1, 0],
    [4, 0, 4, 1, 1],
    [1, 1, 0, 5, 4],
    [0, 1, 2, 4, 0],
], dtype=float)
mask = R > 0

rng = np.random.default_rng(0)
k = 2                                    # size of each taste vector
U = rng.normal(0, 0.1, (R.shape[0], k))  # one vector per user
V = rng.normal(0, 0.1, (R.shape[1], k))  # one vector per restaurant
lr, reg = 0.05, 0.1                      # learning rate and L2 regularisation

for epoch in range(2_000):
    error = (R - U @ V.T) * mask         # only score the known ratings
    U += lr * (error @ V - reg * U)      # gradient step for users
    V += lr * (error.T @ U - reg * V)    # gradient step for restaurants

pred = U @ V.T
rmse = np.sqrt((((R - pred) * mask) ** 2).sum() / mask.sum())
print("known-rating RMSE:", round(float(rmse), 2))
print("user 0, restaurant 2 (unrated):", round(float(pred[0, 2]), 1))
print("user 2, restaurant 2 (unrated):", round(float(pred[2, 2]), 1))
```

```text
known-rating RMSE: 0.05
user 0, restaurant 2 (unrated): 4.8
user 2, restaurant 2 (unrated): 2.2
```

User 0 rates like user 1, who gave restaurant 2 four stars, so the model predicts a high rating. User 2 has opposite tastes and gets a low one. The two numbers in each taste vector are learned, not designed; after training they often line up with something real, such as "likes desi food" versus "likes fast food".

### Content-based and embedding-based

**Content-based** recommenders compare item descriptions. Turn each product title and description into a TF-IDF vector (Chapter 37) or an embedding (Chapter 41), then recommend the nearest items to what the user viewed. This works on day one for a brand-new item, which collaborative filtering cannot do. Large systems use a **two-tower model**: one neural network embeds the user (history, location, time), another embeds the item, and both are trained so that a user's vector is close to the items they clicked. At serving time the item vectors sit in a vector index (pgvector, Chapter 41) and recommendation becomes a nearest-neighbour search.

> **Difference:** **collaborative filtering vs content-based filtering.** Collaborative filtering uses behaviour only ("people who bought this also bought"), so it finds surprising links such as phones and power banks, but it knows nothing about new items or new users. Content-based filtering uses item features, so it handles new items at once, but it only recommends things that look like what you already saw. Most real systems are hybrids.

> **Real-world example:** An online store like **Daraz** could build recommendations in two stages. **Candidate generation** pulls a few hundred items from several sources: item-item similarity from purchase history, nearest neighbours of the product's embedding for new listings, and best sellers in the user's city. **Ranking** then scores those candidates with a gradient-boosted model (section 45.3) trained on past clicks, using features such as price, discount, seller rating and delivery time. Business rules come last: hide out-of-stock items, avoid showing five phone cases in a row and respect sponsored slots. The heavy similarity tables are rebuilt nightly, as in the Amazon paper, so each page view stays a fast lookup.

> **Common mistake:** Measuring a recommender only by offline accuracy on past data. A model can score well at predicting what users bought anyway while adding no new sales. Offline metrics such as recall@k are good for comparing versions quickly, but the real test is an A/B test (Chapter 44) on clicks, orders and long-term return visits.

> **In one line:** Recommenders find candidates from behaviour, content or embeddings, then rank them; collaborative filtering learns from who-did-what, content-based from what things are.

## 45.8 Time-series models

A **time series** is a sequence of measurements in time order: orders per day, GPS points per second, a patient's heart rate. Chapter 44 covers the basics: resampling, rolling windows, seasonality and simple forecasts. This section covers the model choices and the one rule that matters most: **never let the model see the future**.

| Approach | Idea | When to use | Library |
|---|---|---|---|
| Naive baselines | Tomorrow = today, or = same day last week | Always, as the bar to beat | pandas |
| Exponential smoothing | Weighted average, recent values count more | One series, clear trend and season | `statsmodels` |
| ARIMA / SARIMA | Model the series from its own past values and past errors | One series, stable patterns | `statsmodels` |
| Prophet | Trend + seasonality + holidays, fitted automatically | Business series with holidays | `prophet` |
| Lag features + boosting | Turn the past into columns, use any regressor | Many related series, extra features | scikit-learn, LightGBM |
| Deep models | LSTMs, temporal CNNs, transformers over sequences | Huge data, many series | PyTorch |

> **The problem it solved:** In 1970 **George Box and Gwilym Jenkins** published a book that turned forecasting into a step-by-step method: make the series stable, find how it depends on its own past, fit an ARIMA model and check its errors. Before that, forecasting was mostly judgement and simple averages. ARIMA was the standard for decades. Today, for businesses with many related series (every restaurant, every city), gradient boosting on lag features often matches or beats it, because one model learns from all the series at once and can use extra columns such as weather or promotions.

### Lag features and time-ordered validation

A **lag feature** is a past value placed in the current row: `lag_1` is yesterday's orders, `lag_7` is the same day last week. A **rolling feature** is a summary of a recent window, such as the mean of the last 7 days. Every one of them must use only the past, so shift before you roll. Then validate with **TimeSeriesSplit**, which always trains on earlier rows and tests on later rows.

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import TimeSeriesSplit

rng = np.random.default_rng(3)
days = pd.date_range("2025-01-01", periods=540, freq="D")
weekly = np.where(days.day_of_week >= 4, 120, 0)          # Fri, Sat, Sun are busier
trend = np.linspace(400, 600, len(days))                  # slow growth
orders = trend + weekly + rng.normal(0, 25, len(days))
df = pd.DataFrame({"orders": orders.round()}, index=days)

# Features may only use the past: lags and rolling means are shifted
df["lag_1"] = df["orders"].shift(1)
df["lag_7"] = df["orders"].shift(7)
df["roll_7"] = df["orders"].shift(1).rolling(7).mean()
df["dow"] = df.index.day_of_week
df = df.dropna()

X, y = df.drop(columns="orders"), df["orders"]
model_mae, naive_mae = [], []
for train_idx, test_idx in TimeSeriesSplit(n_splits=5, test_size=28).split(X):
    model = HistGradientBoostingRegressor(random_state=0)
    model.fit(X.iloc[train_idx], y.iloc[train_idx])
    model_mae.append(mean_absolute_error(y.iloc[test_idx], model.predict(X.iloc[test_idx])))
    # Baseline: "same day last week"
    naive_mae.append(mean_absolute_error(y.iloc[test_idx], X["lag_7"].iloc[test_idx]))

print(f"seasonal naive MAE: {np.mean(naive_mae):.1f} orders/day")
print(f"boosted lags MAE:   {np.mean(model_mae):.1f} orders/day")
```

```text
seasonal naive MAE: 25.4 orders/day
boosted lags MAE:   22.4 orders/day
```

The model beats "same day last week" by about 3 orders a day. That is a modest win, and it is the honest kind: each test window of 28 days came strictly after its training data. Note that this setup forecasts one day ahead, because `lag_1` needs yesterday's real value. To forecast a whole week ahead, either use only lags of 7 or more, or predict one day, feed the prediction back in and repeat.

> **Difference:** **random K-fold vs time-series split.** Random K-fold mixes rows from all dates into every fold, so the model trains on next month and is tested on last month. On time series that gives scores far better than anything you will see in production. `TimeSeriesSplit` keeps time order: train on the past, test on the following window. Use it, or a simple "train before date X, test after", for anything indexed by time.

> **Common mistake:** Building a rolling feature without `shift(1)`. `df["orders"].rolling(7).mean()` includes today's value, which is the very thing you are trying to predict, so the model looks brilliant in testing and fails in production. Shift first, roll second, and check one row by hand.

> **Real-world example:** A food delivery app like **foodpanda** could forecast orders per restaurant per hour for the next day. One LightGBM model would train on all restaurants together, with lag features (same hour yesterday, same hour last week), calendar features (day of week, Ramadan, public holidays, cricket match days) and weather. The forecast would decide how many riders to schedule in each area and warn busy kitchens before Friday night. The team would judge it against the seasonal naive baseline, per area, before trusting it.

> **In one line:** Forecasting is supervised learning on the past only: build shifted lag features, validate in time order, and always beat the naive baseline first.

## 45.9 Neural network families at a glance

Chapter 38 builds neural networks from the neuron upwards. All the families below share the same parts: layers of weights, an activation function, a loss and backpropagation. They differ in how they connect inputs, which is called the **architecture**, and each architecture matches a shape of data.

| Family | Built for | Key idea | Full detail |
|---|---|---|---|
| MLP | Fixed-size vectors, tables | Every input connects to every neuron | 38.4, 38.15 |
| CNN | Images, also audio spectrograms | Small filters slide over the input and share weights | 38.16 |
| RNN / LSTM | Sequences, older text and series models | A hidden state carried from step to step | 38.17 |
| Transformer | Text, now also images, audio and more | Attention lets every position look at every other | 39.7 to 39.10 |
| Autoencoder | Compression, anomaly detection | Squeeze the input, then rebuild it | 45.10 |
| GAN | Generating realistic samples | A generator and a critic compete | 45.11 |
| Diffusion model | Generating images, audio, video | Learn to remove noise step by step | 45.12 |
| Graph neural network | Networks of connected things | Each node collects messages from its neighbours | 45.13 |

> **In one line:** Every neural network family is the same building blocks wired to match the shape of the data: grids for images, sequences for text and time, graphs for connections.

## 45.10 Autoencoders

An **autoencoder** is a network trained to output its own input. That sounds pointless until you add a **bottleneck**: a middle layer much smaller than the input. The first half, the **encoder**, must squeeze the input into a few numbers. The second half, the **decoder**, must rebuild the input from them. To succeed, the network has to learn the real structure of the data and throw away the noise.

```text
  input (20 numbers)
        │
   ┌────▼────┐
   │ encoder │   20 -> 8 -> 3
   └────┬────┘
        ▼
   [ 3 numbers ]   the bottleneck, also called the "code" or latent vector
        │
   ┌────▼────┐
   │ decoder │   3 -> 8 -> 20
   └────┬────┘
        ▼
  rebuilt input (20 numbers)     loss = how different it is from the input
```

Uses: compressing data, removing noise from images, learning features without labels, and **anomaly detection**. Train only on normal data. Normal rows will rebuild well; strange rows will rebuild badly, so a high **reconstruction error** is an alarm.

```python
import torch
from torch import nn

torch.manual_seed(0)
# 2,000 normal "sensor readings" with 20 numbers each that follow a hidden 3-number pattern
hidden = torch.randn(2_000, 3)
mixing = torch.randn(3, 20)
normal = hidden @ mixing + 0.05 * torch.randn(2_000, 20)

model = nn.Sequential(
    nn.Linear(20, 8), nn.ReLU(),
    nn.Linear(8, 3),                 # bottleneck: squeeze 20 numbers into 3
    nn.Linear(3, 8), nn.ReLU(),
    nn.Linear(8, 20),                # rebuild the 20 numbers
)
opt = torch.optim.Adam(model.parameters(), lr=1e-2)
loss_fn = nn.MSELoss()

for epoch in range(300):
    opt.zero_grad()
    loss = loss_fn(model(normal), normal)   # the target is the input itself
    loss.backward()
    opt.step()

model.eval()
with torch.no_grad():
    weird = torch.randn(5, 20)              # readings that ignore the pattern
    err_normal = ((model(normal[:5]) - normal[:5]) ** 2).mean(dim=1)
    err_weird = ((model(weird) - weird) ** 2).mean(dim=1)
print("error on normal rows:", [round(e, 3) for e in err_normal.tolist()])
print("error on weird rows: ", [round(e, 3) for e in err_weird.tolist()])
```

```text
error on normal rows: [0.004, 0.003, 0.003, 0.003, 0.004]
error on weird rows:  [1.186, 0.992, 0.545, 0.856, 1.033]
```

The weird rows have errors hundreds of times larger. In production, set the alarm threshold at a high percentile (say the 99.9th) of the errors on a clean validation set.

A **variational autoencoder** (VAE), published by **Diederik Kingma and Max Welling** in 2013, makes the bottleneck a probability distribution instead of fixed numbers. You can then sample new codes and decode them into new examples, which makes it a generative model. The image generators in section 45.12 use a VAE to move between pixels and a smaller "latent" space.

> **In one line:** An autoencoder learns to rebuild its input through a narrow bottleneck, so it captures the structure of normal data and struggles with anything unusual.

## 45.11 Generative adversarial networks (GANs)

A **GAN** has two networks that compete. The **generator** takes random noise and tries to produce fake samples that look real. The **discriminator** sees real and fake samples and tries to tell them apart. The generator learns from the discriminator's mistakes. As the discriminator gets sharper, the generator must get better, until its fakes are hard to tell from real data.

> **Analogy:** In the hospital from the start of this chapter, think of a forger making fake prescriptions and the pharmacist checking them. Every rejected fake teaches the forger what the pharmacist looks for. Every fake that slips through teaches the pharmacist a new detail to check. Over time both become experts. The GAN keeps the forger (generator) and throws the pharmacist (discriminator) away after training.

> **From the past:** In 2014 **Ian Goodfellow**, then a PhD student at the Université de Montréal, published "Generative Adversarial Nets" with colleagues including his supervisor **Yoshua Bengio**, at the NIPS conference. Goodfellow has said the idea came to him during an argument with friends at a bar in Montreal about how to make a network generate images, and that he coded it the same night and it worked on the first try. Within a few years GAN variants produced photo-realistic faces of people who do not exist. The same power brought harm: realistic fake faces and swapped faces in videos, later called **deepfakes**, became tools for fraud and harassment. The lesson is that a generative technique arrives with its misuse attached, so detection, consent and watermarking are part of the engineering, not an afterthought.

### A GAN that learns delivery times

The smallest useful GAN learns a one-dimensional distribution. Real data here is delivery times around 35 minutes with a spread of 5. The generator never sees a real sample. It only learns through the discriminator's verdicts.

```python
import torch
from torch import nn

torch.manual_seed(0)

def real_batch(n: int) -> torch.Tensor:
    # "Real data": delivery times in minutes, roughly normal around 35 with spread 5
    return 35 + 5 * torch.randn(n, 1)

generator = nn.Sequential(nn.Linear(4, 32), nn.ReLU(), nn.Linear(32, 1))
discriminator = nn.Sequential(nn.Linear(1, 32), nn.LeakyReLU(0.2), nn.Linear(32, 1))
# beta1 = 0.5 instead of Adam's default 0.9 is a common, stabler choice for GANs
g_opt = torch.optim.Adam(generator.parameters(), lr=5e-4, betas=(0.5, 0.999))
d_opt = torch.optim.Adam(discriminator.parameters(), lr=5e-4, betas=(0.5, 0.999))
bce = nn.BCEWithLogitsLoss()            # sigmoid + binary cross-entropy in one step

def scale(x):                           # keep numbers near 0 for stable training
    return (x - 35) / 10

for step in range(5_000):
    # 1. Train the discriminator: real -> 1, fake -> 0
    real = scale(real_batch(64))
    fake = generator(torch.randn(64, 4)).detach()   # detach: do not update G here
    d_loss = bce(discriminator(real), torch.ones(64, 1)) + \
             bce(discriminator(fake), torch.zeros(64, 1))
    d_opt.zero_grad(); d_loss.backward(); d_opt.step()

    # 2. Train the generator: make D say "real" (1) for fakes
    fake = generator(torch.randn(64, 4))
    g_loss = bce(discriminator(fake), torch.ones(64, 1))
    g_opt.zero_grad(); g_loss.backward(); g_opt.step()

with torch.no_grad():
    samples = generator(torch.randn(5_000, 4)) * 10 + 35   # undo the scaling
print(f"generated mean {samples.mean():.1f}, std {samples.std():.1f}")
```

```text
generated mean 35.4, std 5.0
```

The generator learned both the centre and the spread. With Adam's default settings (learning rate 1e-3, beta1 of 0.9) and 3,000 steps, the same script produced a mean of 28.3 and a spread of only 1.4. That is a small version of the most famous GAN problem, **mode collapse**: the generator finds a narrow set of outputs that fools the current discriminator and stops covering the real variety. GAN training is a balance between two learners, and small changes in learning rates or steps can tip it.

> **Common mistake:** Reading the GAN losses as a progress bar. In normal training a falling loss means progress. In a GAN the two losses fight each other, so they wobble even when training goes well, and they can look fine while the generator has collapsed. Look at samples regularly, and track a sample-quality measure (for images, the **FID** score, which compares statistics of real and generated images).

> **Difference:** **GAN vs VAE.** A VAE is trained with one clear loss (rebuild the input and keep the codes well-behaved), so it trains steadily, but its samples tend to be blurry. A GAN has no rebuild loss, only the critic's verdict, so its samples can be very sharp, but training is unstable and it can miss parts of the data. For images, both have now largely given way to diffusion models.

> **In one line:** A GAN trains a generator against a discriminator until fakes look real; it gives sharp samples but is famously hard to train.

## 45.12 Diffusion models

A **diffusion model** learns to create data by learning to remove noise. Training has a simple recipe:

1. Take a real sample (an image, or here one number).
2. Add a known amount of random noise to it. Step 1 adds a little; step 100 leaves almost pure noise. This is the **forward process**.
3. Train a network to look at the noisy sample and the step number, and predict the noise that was added.

To generate, start from pure noise and run the network backwards: predict the noise, remove a bit of it, repeat for every step down to 0. This is the **reverse process**. Out comes a new sample that looks like the training data.

```text
 Forward (fixed, no learning)        Reverse (learned)
 real ──► a bit noisy ──► ... ──►    pure noise ──► less noisy ──► ... ──► new
 x_0       x_1                x_T    x_T            x_T-1                  x_0
```

> **The problem it solved:** GANs gave sharp images but unstable training and missed variety. In 2015 **Jascha Sohl-Dickstein** and colleagues described diffusion as a way to learn data by reversing a noise process. In 2020 **Jonathan Ho, Ajay Jain and Pieter Abbeel** published "Denoising Diffusion Probabilistic Models" (DDPM), with the simple "predict the noise" loss, and showed image quality that matched GANs while training steadily. Soon after, **latent diffusion**, from Robin Rombach and colleagues (presented at CVPR 2022), ran the process on a small compressed version of the image made by a VAE (section 45.10) instead of on raw pixels. That made it cheap enough to run on a consumer GPU, and it became the basis of Stable Diffusion.

### A tiny diffusion model in PyTorch

The data has two groups, values near -2 and near +2. A model that only learned the average would output 0. A good generator must produce both groups.

```python
import torch
from torch import nn

torch.manual_seed(0)
T = 100                                           # number of noise steps
betas = torch.linspace(1e-4, 0.1, T)              # how much noise each step adds
alphas = 1 - betas
alpha_bar = torch.cumprod(alphas, dim=0)          # share of signal left after t steps

def real_batch(n: int) -> torch.Tensor:
    # Two groups: values near -2 and near +2 (think "short" and "long" trips)
    centres = torch.where(torch.rand(n, 1) < 0.5, -2.0, 2.0)
    return centres + 0.3 * torch.randn(n, 1)

# The network sees a noisy value and the step number, and guesses the noise
net = nn.Sequential(nn.Linear(2, 64), nn.SiLU(), nn.Linear(64, 64), nn.SiLU(),
                    nn.Linear(64, 1))
opt = torch.optim.Adam(net.parameters(), lr=1e-3)

for step in range(4_000):
    x0 = real_batch(256)
    t = torch.randint(0, T, (256,))
    noise = torch.randn_like(x0)
    ab = alpha_bar[t].unsqueeze(1)
    xt = ab.sqrt() * x0 + (1 - ab).sqrt() * noise         # forward process in one jump
    pred = net(torch.cat([xt, t.unsqueeze(1) / T], dim=1))
    loss = ((pred - noise) ** 2).mean()                   # learn to predict the noise
    opt.zero_grad(); loss.backward(); opt.step()

# Reverse process: start from pure noise and remove a little noise at each step
with torch.no_grad():
    x = torch.randn(2_000, 1)
    for t in reversed(range(T)):
        t_col = torch.full((2_000, 1), t / T)
        eps = net(torch.cat([x, t_col], dim=1))
        x = (x - betas[t] / (1 - alpha_bar[t]).sqrt() * eps) / alphas[t].sqrt()
        if t > 0:
            x += betas[t].sqrt() * torch.randn_like(x)    # DDPM adds fresh noise each step

left, right = x[x < 0], x[x >= 0]
print(f"left group:  {len(left)} samples, mean {left.mean():.2f}")
print(f"right group: {len(right)} samples, mean {right.mean():.2f}")
```

```text
left group:  1037 samples, mean -2.01
right group: 963 samples, mean 2.02
```

Both groups came back in roughly equal numbers, at the right places. An image model is the same loop with two changes: the network is a large U-Net or transformer that sees a whole image (or its latent), and it also receives a text embedding of the prompt, so it removes noise "towards" the description.

### Using a real image model

For real work you load a trained pipeline from Hugging Face's `diffusers` library. This needs a GPU with enough memory and downloads several gigabytes on first use.

```python
import torch
from diffusers import AutoPipelineForText2Image  # pip install diffusers transformers

pipe = AutoPipelineForText2Image.from_pretrained(
    "stabilityai/sdxl-turbo", torch_dtype=torch.float16, variant="fp16"
)
pipe.to("cuda")

# SDXL-Turbo is distilled to work in a single step, without classifier-free guidance
image = pipe(
    prompt="a watercolour of a rickshaw on a rainy Lahore street",
    num_inference_steps=1,
    guidance_scale=0.0,
).images[0]
image.save("rickshaw.png")
```

> **Warning:** Every model on the Hugging Face Hub has its own licence, and many image models allow only research or non-commercial use. Read the model card before you put a model in a client's product. Also check what the client may generate: images of real people, logos and copyrighted characters raise legal risks, and Chapter 43 (section 43.14) covers the responsible AI side.

> **Looking ahead:** Diffusion and related "flow matching" methods are now used for video, audio and 3-D generation as well as images, and many recent models replace the U-Net with a transformer. The visible trend is towards far fewer sampling steps, so generation in under a second on a laptop or phone is likely to become normal. Expect more products to mix an LLM for planning with a diffusion model for pixels. To be ready, learn the core loop in this section well, learn the `diffusers` library, and learn the legal side: licences, consent for real faces and content labelling.

> **In one line:** A diffusion model learns to predict the noise added to data, then creates new data by starting from noise and removing it step by step.

## 45.13 Graph neural networks

Some data is a **graph**: things (**nodes**) joined by relationships (**edges**). Wallet accounts joined by transfers, users joined by friendships, molecules made of atoms joined by bonds, roads joined at junctions. A table forces each row to stand alone. A graph keeps the connections, and connections often carry the signal: a new account is suspicious mainly because of who it sends money to.

A **graph neural network** (GNN) updates each node's vector by collecting **messages** from its neighbours, a step called **message passing**. After one layer, each node knows about its direct neighbours. After two layers, it knows about neighbours of neighbours. The **graph convolutional network** (GCN) of **Thomas Kipf and Max Welling** (published 2016, presented 2017) is the classic version: average the neighbours' vectors (including your own), multiply by learned weights, apply an activation.

> **The problem it solved:** CNNs work because pixels sit on a regular grid, and transformers because tokens sit in a sequence. Graphs have no fixed order and every node has a different number of neighbours, so neither design fits. Before GNNs, people turned graphs into tables by hand (count of neighbours, number of triangles) and lost most of the structure. GNNs learn directly on the graph, with weights shared across all nodes, just as a CNN shares a filter across all pixels.

### A GCN from scratch

Eight wallet accounts form two groups joined by one link. Only two accounts have labels. The GNN must label the rest from features plus connections.

```python
import torch
from torch import nn

torch.manual_seed(0)
# 8 wallet accounts. An edge means "sent money to" or "logged in from the same phone".
edges = [(0, 1), (1, 2), (2, 0), (2, 3),          # group A: 0-3
         (4, 5), (5, 6), (6, 7), (7, 4), (4, 6),  # group B: 4-7 (a tight ring)
         (3, 4)]                                  # one link between the groups
n = 8
A = torch.zeros(n, n)
for a, b in edges:
    A[a, b] = A[b, a] = 1
A_hat = A + torch.eye(n)                          # each node also keeps its own features
deg_inv_sqrt = A_hat.sum(dim=1).pow(-0.5)
A_norm = deg_inv_sqrt[:, None] * A_hat * deg_inv_sqrt[None, :]   # GCN normalisation

# Node features: [account age, transfers per day], both scaled to 0-1
X = torch.tensor([[0.9, 0.1], [0.8, 0.2], [0.7, 0.1], [0.6, 0.3],
                  [0.1, 0.9], [0.2, 0.8], [0.1, 0.7], [0.5, 0.5]])
y = torch.tensor([0, 0, 0, 0, 1, 1, 1, 1])        # 1 = part of a fraud ring
train_mask = torch.tensor([True, False, False, False, True, False, False, False])

class GCN(nn.Module):
    def __init__(self):
        super().__init__()
        self.lin1 = nn.Linear(2, 8)
        self.lin2 = nn.Linear(8, 2)

    def forward(self, x, a_norm):
        h = torch.relu(a_norm @ self.lin1(x))     # message passing: average neighbours
        return a_norm @ self.lin2(h)              # second hop

model = GCN()
opt = torch.optim.Adam(model.parameters(), lr=0.05)
for epoch in range(200):
    out = model(X, A_norm)
    loss = nn.functional.cross_entropy(out[train_mask], y[train_mask])  # only 2 labels!
    opt.zero_grad(); loss.backward(); opt.step()

pred = model(X, A_norm).argmax(dim=1)
print("predicted:", pred.tolist())
print("true:     ", y.tolist())
```

```text
predicted: [0, 0, 0, 1, 1, 1, 1, 1]
true:      [0, 0, 0, 0, 1, 1, 1, 1]
```

Seven of eight are right from two labels. Account 7 has neutral features (0.5, 0.5), and its neighbours pulled it into the ring correctly. Account 3 is wrong: it is the bridge between the groups, so it receives messages from both sides. Bridge nodes are hard for GNNs and for human investigators alike, which is why a GNN score should start a review, not end one.

For real graphs use **PyTorch Geometric** (`pip install torch_geometric`), which provides layers such as `GCNConv`, `SAGEConv` and `GATConv`, sparse adjacency that scales to millions of edges, and data loaders that sample neighbourhoods. **DGL** is the main alternative.

> **Difference:** **a graph database vs a graph neural network.** A graph database such as Neo4j (Chapter 47) stores nodes and edges and answers exact queries: "find every account within three transfers of this one". A GNN learns a vector per node from the structure and features, and answers fuzzy questions: "how much does this account look like known fraud?". They work well together: the database supplies the subgraph, the GNN scores it.

> **Real-world example:** A payments app or a bank could build a graph each night: accounts as nodes, transfers, shared devices and shared CNIC (national ID) numbers as edges. Known mule accounts from past investigations are the labels. A GNN would score every account, and accounts in tight rings that pass money quickly to cash-out points would rise to the top of the risk team's queue. Rules still block clear cases, and a person reviews every account before it is frozen.

> **In one line:** A graph neural network lets each node learn from its neighbours through message passing, so connections become features.

## 45.14 Computer vision: OpenCV, YOLO, segmentation and OCR

**Computer vision** (CV) gets information from images and video. The tasks form a ladder, from coarse to fine:

| Task | Question | Output | Typical tool |
|---|---|---|---|
| Classification | What is in this image? | One label per image | CNN or ViT (38.16, 38.19) |
| Object detection | What objects, and where? | Boxes with labels and confidence | YOLO |
| Semantic segmentation | Which class is each pixel? | A label per pixel | U-Net, YOLO semantic models |
| Instance segmentation | Which object does each pixel belong to? | A mask per object | YOLO `-seg`, Mask R-CNN, SAM |
| Pose estimation | Where are the body joints? | Key points | YOLO `-pose` |
| Tracking | Is this the same object as in the last frame? | IDs over time | ByteTrack, BoT-SORT |

### OpenCV basics

**OpenCV** is the standard library for classic image processing: reading files and cameras, resizing, colour conversion, blurring, edge detection and finding shapes. In Python an image is just a NumPy array of shape `(height, width, channels)`. This example draws its own test image, so it needs no files.

```python
import cv2   # pip install opencv-python
import numpy as np

# Make a test image instead of loading one: a white page with three dark shapes
img = np.full((300, 400, 3), 255, dtype=np.uint8)          # height, width, BGR channels
cv2.rectangle(img, (30, 40), (130, 140), (40, 40, 40), -1)  # -1 = filled
cv2.circle(img, (230, 90), 50, (60, 60, 60), -1)
cv2.rectangle(img, (300, 180), (380, 280), (20, 20, 20), -1)
cv2.imwrite("shapes.png", img)

img = cv2.imread("shapes.png")                 # NumPy array, BGR order, not RGB
print("shape:", img.shape, "dtype:", img.dtype)

gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)   # 3 channels -> 1
blur = cv2.GaussianBlur(gray, (5, 5), 0)       # smooth away small noise
edges = cv2.Canny(blur, 50, 150)               # white pixels where brightness jumps
_, mask = cv2.threshold(blur, 128, 255, cv2.THRESH_BINARY_INV)  # dark shapes -> white

contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
print("edge pixels:", int((edges > 0).sum()))
for c in sorted(contours, key=lambda c: cv2.boundingRect(c)[0]):   # left to right
    x, y, w, h = cv2.boundingRect(c)
    print(f"object at x={x}, y={y}, size {w}x{h}, area {cv2.contourArea(c):.0f}")

small = cv2.resize(img, (200, 150))            # (width, height) order here
print("resized:", small.shape)
```

```text
shape: (300, 400, 3) dtype: uint8
edge pixels: 1096
object at x=30, y=40, size 101x101, area 9998
object at x=181, y=41, size 99x99, area 7586
object at x=300, y=180, size 81x101, area 7998
resized: (150, 200, 3)
```

> **Common mistake:** Forgetting that OpenCV stores colours as **BGR**, while Matplotlib, PIL and almost every deep learning model expect **RGB**. Faces look blue and models lose accuracy without any error message. Convert with `cv2.cvtColor(img, cv2.COLOR_BGR2RGB)` before plotting or feeding a model. A second trap from the same output: NumPy shapes are `(height, width)`, but `cv2.resize` takes `(width, height)`.

### Object detection with YOLO

**YOLO** ("You Only Look Once") detects all objects in one pass of a CNN, which makes it fast enough for live video. **Joseph Redmon** and colleagues introduced it in 2015. Today the most used versions come from the company **Ultralytics**, whose `ultralytics` package trains, runs and exports YOLO models for detection, segmentation, classification, pose and tracking. At the time of writing its current family is **YOLO26**; check the Ultralytics docs for the latest model names.

```python
from ultralytics import YOLO   # pip install ultralytics

model = YOLO("yolo26n.pt")     # "n" = nano, the smallest; downloads on first use
results = model("https://ultralytics.com/images/bus.jpg", conf=0.4)  # skip weak boxes

for result in results:                       # one Results object per image
    for box in result.boxes:
        name = result.names[int(box.cls)]    # class id -> label, e.g. "person"
        x1, y1, x2, y2 = box.xyxy[0].tolist()
        print(f"{name:<8} {float(box.conf):.2f} at ({x1:.0f}, {y1:.0f}, {x2:.0f}, {y2:.0f})")
    result.save(filename="bus_detected.jpg") # image with boxes drawn
```

The pretrained model knows the 80 everyday classes of the **COCO** dataset (person, car, bus, bottle and so on). For your own classes, such as "medicine box" and "price tag", label a few hundred images with boxes, list the image folders and class names in a small dataset YAML file (for example `medicine.yaml`), and fine-tune from the pretrained weights:

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")                  # start from pretrained weights
model.train(data="medicine.yaml", epochs=50, imgsz=640)
metrics = model.val()                       # mAP on the validation images
model.export(format="onnx")                 # or "tflite"/"coreml" for phones
```

> **Warning:** The `ultralytics` package is licensed under **AGPL-3.0**. If you ship it, or models trained with it, inside a product, the AGPL can require you to publish your source code unless you buy an Enterprise licence from Ultralytics. Check this with the client before you build on it. The package was also hit by a supply-chain attack in December 2024 (Chapter 34), so pin its version and install from trusted sources.

### Segmentation and OCR

For pixel-level outlines, load a segmentation model such as `YOLO("yolo26n-seg.pt")`; each result then has `result.masks`. Meta's **Segment Anything** models (SAM) can cut out any object you point at, without training, and are useful for labelling data quickly.

**OCR** (optical character recognition) turns text in images into strings. **Tesseract** is the classic open-source engine (`pytesseract` wraps it, and Urdu language data is available). Deep learning OCR libraries such as **EasyOCR** and **PaddleOCR** cope better with photos taken at an angle. Vision LLMs (Chapter 40, section 40.11) can read and also understand a document in one call, at a higher cost per image.

> **From the past:** On 18 March 2018 a self-driving test car run by **Uber** struck and killed **Elaine Herzberg** as she walked a bicycle across a road at night in Tempe, Arizona. The US National Transportation Safety Board found that the car's system detected her about 5.6 seconds before the crash. It kept changing its classification, between vehicle, bicycle and "other", and each change threw away the object's tracking history, so it could not predict her path. The design did not expect pedestrians outside crosswalks. The system's own emergency braking was disabled while the car drove itself, and the safety driver was looking at her phone. The lesson for anyone building vision systems is that detection accuracy is not safety: tracking, assumptions about the real world, and what happens when the model is unsure must all be designed and tested.

> **Difference:** **classification vs detection vs segmentation.** Classification gives one label for the whole image: "this photo contains a medicine box". Detection gives a box and label for each object: "two medicine boxes, here and here". Segmentation gives the exact pixels of each object. Each step up needs more detailed labels and more compute, so use the coarsest task that answers the product question.

> **Real-world example:** **Pillpoint** could let a pharmacist photograph a shelf. A fine-tuned YOLO model finds each medicine box, OpenCV crops and straightens each one, and OCR reads the brand name and expiry date. The names are matched against the stock table in PostgreSQL, and boxes near expiry are flagged. A **hospital** pharmacy could use the same pipeline at the dispensing counter to check that the box in the photo matches the prescription before it is handed over, with a pharmacist confirming every mismatch.

> **Looking ahead:** Two trends in vision are already visible. **Open-vocabulary** detectors and segmenters accept a text prompt ("find the expiry date", "find helmets") instead of a fixed class list, so many projects will need less labelling. And small models exported to ONNX, TFLite or Core ML increasingly run on the phone itself, which keeps images private and removes server cost. Expect more Flutter apps with on-device detection. To prepare, learn the export step and test speed on a real low-end Android phone, not only on your laptop.

> **In one line:** OpenCV handles pixels, YOLO finds and outlines objects, OCR reads text, and safety depends on what you do with uncertain detections.

## 45.15 Speech and audio

Sound reaches a computer as a **waveform**: a long list of air-pressure measurements, taken thousands of times a second. The **sample rate** says how many: 16,000 per second (16 kHz) is normal for speech, 44,100 for music. One second of speech is 16,000 numbers, far too many and too raw to feed a model directly.

So most audio models first build a **spectrogram**: cut the waveform into short overlapping windows (about 25 milliseconds), and for each window measure how strong each frequency is with a Fourier transform. The result is a 2-D grid, time by frequency, that looks like an image. A **mel spectrogram** squeezes the frequency axis to match how human hearing works. Once audio is an image-like grid, CNNs and transformers can process it.

```python
import numpy as np

sample_rate = 16_000                       # 16,000 numbers per second, common for speech
t = np.arange(0, 1.0, 1 / sample_rate)     # one second of time stamps
# Half a second of a 440 Hz tone, then half a second of an 880 Hz tone
wave = np.where(t < 0.5, np.sin(2 * np.pi * 440 * t), np.sin(2 * np.pi * 880 * t))
print("raw audio:", wave.shape, "numbers")

frame, hop = 400, 160                      # 25 ms windows, moved 10 ms each time
window = np.hanning(frame)                 # fade window edges to avoid false frequencies
frames = [wave[i:i + frame] * window for i in range(0, len(wave) - frame, hop)]
spec = np.abs(np.fft.rfft(frames, axis=1))  # strength of each frequency in each window
freqs = np.fft.rfftfreq(frame, d=1 / sample_rate)
print("spectrogram:", spec.shape, "(time steps x frequency bins)")

for i in [10, 80]:                         # one window in each half
    print(f"window {i}: strongest frequency = {freqs[spec[i].argmax()]:.0f} Hz")
```

```text
raw audio: (16000,) numbers
spectrogram: (98, 201) (time steps x frequency bins)
window 10: strongest frequency = 440 Hz
window 80: strongest frequency = 880 Hz
```

The 16,000 raw numbers became 98 time steps of 201 frequency strengths, and the change of note shows up clearly. Libraries such as `librosa` and `torchaudio` do this (plus the mel step) in one call.

**Whisper**, released by OpenAI as open weights in 2022, is a transformer trained on a very large amount of multilingual audio, including Urdu. You can run it locally:

```python
import whisper   # pip install openai-whisper (also needs ffmpeg installed on the system)

model = whisper.load_model("turbo")                  # downloads weights on first use
result = model.transcribe("voice_note.mp3", language="ur")
print(result["text"])
for seg in result["segments"]:                       # timed pieces of the transcript
    print(f'{seg["start"]:.1f}s - {seg["end"]:.1f}s: {seg["text"]}')
```

For hosted speech-to-text and text-to-speech through the OpenAI API, with model names kept in configuration, see Chapter 71.

> **In one line:** Audio models turn sound into a time-by-frequency picture and then use the same CNNs and transformers as images and text.

## 45.16 Reinforcement learning

In **reinforcement learning** (RL) nobody gives the model the right answers. An **agent** acts in an **environment**, sees the new **state**, and receives a **reward**, a number that says how good the result was. The goal is a **policy**, a rule for choosing actions, that collects the most reward over time. Chapter 36 (section 36.3) introduced the idea; this section makes it concrete.

```text
          action a_t
   ┌───────────────────────┐
   │                       ▼
 ┌─┴─────┐           ┌─────────────┐
 │ agent │           │ environment │
 └─▲─────┘           └──────┬──────┘
   │   new state s_t+1,     │
   └── reward r_t+1 ────────┘
```

| Term | Meaning | FrozenLake example below |
|---|---|---|
| State | What the agent can see now | Which square it stands on |
| Action | What it can do | Move left, down, right or up |
| Reward | Score after an action | 1 for reaching the goal, else 0 |
| Episode | One run from start to end | Start square until goal or a hole |
| Policy | Rule: state to action | "On square 6, go down" |
| Discount (gamma) | How much future reward counts | 0.95: later reward is worth a bit less |
| Exploration | Trying actions to learn about them | Random moves with probability epsilon |

> **From the past:** In March 2016 in Seoul, **AlphaGo**, built by Google's DeepMind, played five games of Go against **Lee Sedol**, one of the strongest players in the world, and won 4 to 1. Go has far too many positions for Deep Blue-style search. AlphaGo used deep neural networks to suggest good moves and to judge positions, trained first on human expert games and then improved by reinforcement learning from games against itself, and combined them with a tree search. In game two its **move 37** looked like a mistake to expert commentators and turned out to be strong. In game four Lee Sedol's own unexpected move 78 confused it, and he won that game. In 2017 DeepMind's **AlphaGo Zero** learned only from self-play, with no human games, and became stronger still. The lesson: when you can simulate an environment cheaply, RL with self-play can go beyond human examples.

### Q-learning on FrozenLake

**Gymnasium** (the maintained successor of OpenAI Gym, now run by the Farama Foundation) provides standard environments with one simple interface: `reset()` and `step(action)`. In **FrozenLake** the agent walks on a 4×4 frozen lake from the start (S) to the goal (G) without falling into holes (H).

```text
 S F F F      S = start, F = frozen (safe), H = hole, G = goal
 F H F H      Reward 1 only when the agent reaches G
 F F F H
 H F F G
```

**Q-learning** keeps a table `Q[state, action]`: the expected future reward of taking an action in a state and then acting well. After each step it nudges the table towards "the reward I got plus the discounted best value of where I landed". This idea is the **Bellman update**.

```python
import gymnasium as gym   # pip install gymnasium
import numpy as np

env = gym.make("FrozenLake-v1", map_name="4x4", is_slippery=False)
n_states = env.observation_space.n      # 16 squares
n_actions = env.action_space.n          # 4 moves: left, down, right, up
Q = np.zeros((n_states, n_actions))     # the table the agent learns

alpha, gamma = 0.8, 0.95                # learning rate, discount for future reward
epsilon = 1.0                           # start by exploring all the time
rng = np.random.default_rng(0)

for episode in range(2_000):
    state, _ = env.reset(seed=int(rng.integers(1_000_000)))
    done = False
    while not done:
        # Epsilon-greedy: sometimes try a random move, otherwise take the best known move
        if rng.random() < epsilon:
            action = int(rng.integers(n_actions))
        else:
            best = np.flatnonzero(Q[state] == Q[state].max())  # break ties at random
            action = int(rng.choice(best))
        next_state, reward, terminated, truncated, _ = env.step(action)
        # Q-learning update: move Q towards reward + discounted best future value
        best_next = 0.0 if terminated else np.max(Q[next_state])
        Q[state, action] += alpha * (reward + gamma * best_next - Q[state, action])
        state = next_state
        done = terminated or truncated
    epsilon = max(0.05, epsilon * 0.995)  # explore less as the agent learns

# Test the learned policy with no exploration
wins = 0
for _ in range(100):
    state, _ = env.reset()
    done = False
    while not done:
        state, reward, terminated, truncated, _ = env.step(int(np.argmax(Q[state])))
        done = terminated or truncated
    wins += reward
print("wins out of 100:", int(wins))
print("best move per square:")
print(np.array(list("LDRU"))[Q.argmax(axis=1)].reshape(4, 4))
```

```text
wins out of 100: 100
best move per square:
[['D' 'L' 'L' 'L']
 ['D' 'L' 'D' 'L']
 ['R' 'D' 'D' 'L']
 ['L' 'R' 'R' 'L']]
```

Follow the letters from the top-left: down, down, right, down, right, right, and the agent reaches the goal. Holes and the goal show "L" only because their table rows are still all zeros: the episode ends there, so no action is ever learned. That is also why the code breaks ties at random. With plain `np.argmax`, an untrained agent always picks the first action (left) on every square, and some runs never find the goal at all. With `is_slippery=True` the ice makes moves random sometimes, and the agent must learn a safer, longer route.

> **Difference:** **terminated vs truncated.** In Gymnasium, `step` returns both. `terminated` means the episode ended because of the task itself: the agent reached the goal or fell in a hole. `truncated` means it was cut off from outside, usually by a time limit. The difference matters for learning: after a real end there is no future value, so `best_next` is 0; after a time-limit cut the future still existed. Older Gym code returned a single `done` flag, so be careful when copying old tutorials.

### Policy gradients on CartPole

A Q-table only works with a few discrete states. In **CartPole** the state is four continuous numbers (cart position and speed, pole angle and spin), so a network replaces the table. **Policy gradient** methods learn the policy directly: a network outputs action probabilities, and after each episode, actions that led to high returns are made more likely. The simplest version is **REINFORCE** (Ronald Williams, 1992).

```python
import gymnasium as gym
import torch
from torch import nn

torch.manual_seed(0)
env = gym.make("CartPole-v1")           # keep a pole upright by moving a cart left or right
policy = nn.Sequential(nn.Linear(4, 64), nn.ReLU(), nn.Linear(64, 2))  # 2 actions
opt = torch.optim.Adam(policy.parameters(), lr=1e-2)
gamma = 0.99

for episode in range(1, 501):
    state, _ = env.reset(seed=episode)
    log_probs, rewards = [], []
    done = False
    while not done:
        logits = policy(torch.as_tensor(state, dtype=torch.float32))
        dist = torch.distributions.Categorical(logits=logits)   # turn scores into choices
        action = dist.sample()
        log_probs.append(dist.log_prob(action))
        state, reward, terminated, truncated, _ = env.step(action.item())
        rewards.append(reward)
        done = terminated or truncated

    # Return G_t: the discounted sum of rewards from step t to the end
    returns, g = [], 0.0
    for r in reversed(rewards):
        g = r + gamma * g
        returns.insert(0, g)
    returns = torch.tensor(returns)
    returns = (returns - returns.mean()) / (returns.std() + 1e-8)  # reduce variance

    # Policy gradient: make actions that led to high returns more likely
    loss = -(torch.stack(log_probs) * returns).sum()
    opt.zero_grad(); loss.backward(); opt.step()

    if episode % 100 == 0:
        print(f"episode {episode}: lasted {len(rewards)} steps")
```

```text
episode 100: lasted 103 steps
episode 200: lasted 109 steps
episode 300: lasted 34 steps
episode 400: lasted 279 steps
episode 500: lasted 295 steps
```

The pole stays up much longer by the end (the maximum is 500 steps), but notice episode 300. RL progress is noisy, and one bad episode is normal. This run took about two and a half minutes on a laptop CPU. For real projects use a tested library such as **Stable-Baselines3**, which implements stronger algorithms like **PPO** (Proximal Policy Optimization) and **DQN** behind a few lines of code.

> **Difference:** **value-based vs policy-based RL.** Value-based methods (Q-learning, DQN) learn how good each action is and then pick the best; they suit a small set of discrete actions. Policy-based methods (REINFORCE, PPO) learn the action probabilities directly; they handle continuous actions, such as a steering angle, and random strategies. **Actor-critic** methods such as PPO combine both: an actor (policy) and a critic (value estimate) that reduces the noise in the actor's updates.

### The link to RLHF

LLMs are trained with RL after pre-training. In **RLHF** (Chapter 39, section 39.12) people rank model answers, a **reward model** learns to predict those rankings, and PPO adjusts the LLM (the policy) to produce answers the reward model scores highly. The "state" is the conversation so far, the "action" is the next token, and the reward arrives at the end of the answer. Chapter 36 (section 36.3) shows what happens when a reward is badly designed: the agent learns to exploit it.

> **Common mistake:** Reaching for RL when the problem is really supervised. If you have historical data with the right answers, such as which rider was the best match for each order, train a classifier or a ranking model. RL is for problems where actions change what happens next and you can try many actions safely, usually in a simulator. Learning by trial and error on real customers, real money or real patients is expensive and can be harmful.

> **Looking ahead:** RL has moved to the centre of LLM training. Since late 2024 several labs, including DeepSeek with its R1 model in January 2025, have described training "reasoning" models with RL on tasks whose answers can be checked automatically, such as maths problems and code with tests. Expect more of this "RL with verifiable rewards" and more agents trained by RL inside simulated software environments. To be ready, learn the vocabulary of this section well (policy, reward, return, PPO), and get used to writing automatic checkers, because a checker is a reward function.

> **In one line:** Reinforcement learning trains a policy by trial and error to maximise reward; Q-learning learns action values, policy gradients learn the actions directly.

## 45.17 TensorFlow and Keras next to PyTorch

Chapter 38 (section 38.21) compares PyTorch, TensorFlow/Keras and JAX. This section shows the same small model in both PyTorch and Keras, so you can read either kind of code in a job or a tutorial.

**Keras** was created by **François Chollet** in 2015 as a simple, high-level API for neural networks, and later became the official high-level API of TensorFlow. **Keras 3** (released in 2023) became multi-backend again: the same Keras code can run on TensorFlow, JAX or PyTorch. You choose the backend with an environment variable.

```python
import os
os.environ["KERAS_BACKEND"] = "torch"   # or "tensorflow" or "jax"; set before importing keras

import keras
import numpy as np
from keras import layers

keras.utils.set_random_seed(0)          # repeatable weights, dropout and shuffling
rng = np.random.default_rng(0)
X = rng.normal(size=(2_000, 10)).astype("float32")
y = (X[:, 0] + X[:, 1] * X[:, 2] > 0).astype("float32")   # a rule with an interaction

model = keras.Sequential([
    keras.Input(shape=(10,)),
    layers.Dense(32, activation="relu"),
    layers.Dropout(0.2),
    layers.Dense(1, activation="sigmoid"),
])
model.compile(optimizer=keras.optimizers.Adam(1e-3),
              loss="binary_crossentropy", metrics=["accuracy"])
history = model.fit(X, y, epochs=20, batch_size=64, validation_split=0.2, verbose=0)
print("Keras", keras.__version__, "backend:", keras.backend.backend())
print("final val accuracy:", round(history.history["val_accuracy"][-1], 2))
model.save("tiny.keras")                # one file: architecture + weights + optimiser
```

```text
Keras 3.15.1 backend: torch
final val accuracy: 0.86
```

In PyTorch the same model is `nn.Sequential(nn.Linear(10, 32), nn.ReLU(), nn.Dropout(0.2), nn.Linear(32, 1))` with `nn.BCEWithLogitsLoss`, and you write the epoch and batch loop yourself, exactly as in Chapter 38 (section 38.14). Trained for the same 20 epochs it reaches about the same validation accuracy. The table maps one to the other.

| Concept | Keras | PyTorch |
|---|---|---|
| Fully connected layer | `layers.Dense(32, activation="relu")` | `nn.Linear(10, 32)` then `nn.ReLU()` |
| Input size | Declared once with `keras.Input` | Given to every `Linear` layer |
| Training | `compile` then `fit` | Your own loop |
| Train/eval mode | Handled by `fit`/`predict` | `model.train()` / `model.eval()` |
| Saving | `model.save("x.keras")` | `torch.save(model.state_dict(), "x.pt")` |
| Mobile export | LiteRT (formerly TensorFlow Lite) | ExecuTorch, or ONNX |

> **Difference:** **Keras vs PyTorch.** Keras gives you a complete training loop with callbacks, metrics and saving, so standard models need very little code. PyTorch gives you building blocks and expects you to write the loop, which costs more lines but makes custom training, such as the GAN in 45.11, easy to write and debug. Most research code and most Hugging Face models are PyTorch-first. Keras is common in teaching, in older production systems and where TensorFlow's mobile tooling is used.

> **In one line:** Keras hides the training loop behind `fit`, PyTorch lets you write it; Keras 3 can even run on PyTorch underneath.

## 45.18 LangChain, LlamaIndex and LangGraph in code

Chapter 41 (section 41.15) explains what LangChain and LlamaIndex are and when not to use them, and Chapter 42 (section 42.12) compares agent frameworks including LangGraph. This section shows working code for each, so you can read and maintain projects that use them. Install `langchain`, `langchain-openai`, `langgraph` and `llama-index`, and set `OPENAI_API_KEY` and `OPENAI_MODEL` in `.env` as in Chapter 40.

### LangChain: prompts, models and chains

LangChain's core idea is the **runnable**: prompts, models, output parsers and tools all share the same methods (`invoke`, `batch`, `stream`) and can be joined with the `|` operator into a **chain**.

```python
import os

from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI

model = ChatOpenAI(model=os.environ["OPENAI_MODEL"], temperature=0)

prompt = ChatPromptTemplate.from_messages([
    ("system", "You are a polite support assistant for a food delivery app. "
               "Reply in {language} in at most two sentences."),
    ("human", "{question}"),
])
chain = prompt | model | StrOutputParser()     # prompt -> model -> plain string
print(chain.invoke({"language": "English", "question": "Where is my order?"}))
```

For structured output, `model.with_structured_output(MyPydanticModel)` returns a runnable that gives you a validated Pydantic object instead of text, the LangChain version of Chapter 40, section 40.7. For an agent, LangChain 1.x provides `create_agent`, which builds a tool-calling loop (on top of LangGraph) from a model and a list of tools:

```python
import os

from langchain.agents import create_agent
from langchain_core.tools import tool

@tool
def order_status(order_id: str) -> str:
    """Return the delivery status of an order by its ID."""
    fake_db = {"A1042": "rider is 5 minutes away"}        # call your NestJS API here
    return fake_db.get(order_id, "order not found")

agent = create_agent(
    model=f"openai:{os.environ['OPENAI_MODEL']}",
    tools=[order_status],
    system_prompt="You help customers track orders. Use the tool; never guess a status.",
)
state = agent.invoke({"messages": [{"role": "user", "content": "Where is order A1042?"}]})
print(state["messages"][-1].content)
```

The `@tool` decorator reads the function's name, type hints and docstring to build the JSON schema that the model sees, which is the same function calling you wrote by hand in Chapter 42.

### LlamaIndex: RAG in a few lines

LlamaIndex focuses on getting your documents into an index and querying them. The default flow loads files, splits them into chunks, embeds them and builds an in-memory vector index.

```python
import os

from llama_index.core import (Settings, SimpleDirectoryReader, StorageContext,
                              VectorStoreIndex, load_index_from_storage)
from llama_index.embeddings.openai import OpenAIEmbedding
from llama_index.llms.openai import OpenAI

Settings.llm = OpenAI(model=os.environ["OPENAI_MODEL"])
Settings.embed_model = OpenAIEmbedding(model="text-embedding-3-small")

documents = SimpleDirectoryReader("docs").load_data()   # every file in ./docs
index = VectorStoreIndex.from_documents(documents)      # chunk, embed, index
index.storage_context.persist(persist_dir="storage")    # save to disk

# Later, or in another process: load instead of re-embedding everything
index = load_index_from_storage(StorageContext.from_defaults(persist_dir="storage"))
query_engine = index.as_query_engine(similarity_top_k=3)
response = query_engine.query("How long do refunds for cancelled orders take?")
print(response)
for node in response.source_nodes:                       # what it retrieved, for citations
    print(node.metadata["file_name"], round(node.score, 2))
```

LlamaIndex has its own package for each provider: `llama-index-llms-openai` and `llama-index-embeddings-openai` are included when you install `llama-index`. For production you would swap the in-memory store for pgvector (`llama-index-vector-stores-postgres`), following Chapter 41.

### LangGraph: workflows as graphs with saved state

LangGraph models an application as a **state graph**. The **state** is a typed dictionary. Each **node** is a function that reads the state and returns the keys it changes. **Edges** decide which node runs next, and a **conditional edge** chooses at run time. A **checkpointer** saves the state after every step, per conversation thread, so a run can pause for a human and resume later. The example below uses plain functions so you can run it without an API key; in a real app the `classify` node would call an LLM with structured output.

```python
from typing import Literal, TypedDict

from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph


class TicketState(TypedDict, total=False):
    message: str
    category: str
    reply: str


def classify(state: TicketState) -> TicketState:
    # In a real app this node calls an LLM with structured output
    text = state["message"].lower()
    if "refund" in text or "charged" in text:
        return {"category": "payment"}
    if "late" in text or "where" in text:
        return {"category": "delivery"}
    return {"category": "other"}


def route(state: TicketState) -> Literal["payment", "delivery", "human"]:
    return "human" if state["category"] == "other" else state["category"]


def payment(state: TicketState) -> TicketState:
    return {"reply": "I have opened a refund check. You will hear back within 24 hours."}


def delivery(state: TicketState) -> TicketState:
    return {"reply": "Your rider is on the way. Track them live in the app."}


def human(state: TicketState) -> TicketState:
    return {"reply": "A support agent will reply shortly."}


builder = StateGraph(TicketState)
builder.add_node("classify", classify)
builder.add_node("payment", payment)
builder.add_node("delivery", delivery)
builder.add_node("human", human)
builder.add_edge(START, "classify")
builder.add_conditional_edges("classify", route)      # route() returns the next node's name
for node in ["payment", "delivery", "human"]:
    builder.add_edge(node, END)

graph = builder.compile(checkpointer=InMemorySaver())  # saves state per conversation thread

config = {"configurable": {"thread_id": "order-1042"}}
result = graph.invoke({"message": "I was charged twice for my biryani"}, config)
print(result["category"], "->", result["reply"])
```

```text
payment -> I have opened a refund check. You will hear back within 24 hours.
```

`InMemorySaver` loses everything when the process stops. In production use a database-backed checkpointer, such as the PostgreSQL one in the `langgraph-checkpoint-postgres` package.

> **Difference:** **LangChain vs LlamaIndex vs LangGraph.** LangChain is a toolkit of shared interfaces for models, prompts, tools and parsers, plus a ready-made agent. LlamaIndex specialises in ingestion and retrieval: loaders, chunking, indexes and query engines. LangGraph is a lower-level runtime for workflows and agents as graphs with saved state, branches, loops and human pauses. They can be used together: a LangGraph node can call a LlamaIndex query engine, which uses a LangChain-compatible model.

> **Common mistake:** Adopting a framework before you understand the calls it makes. When an answer is wrong you must see the exact prompt, retrieved chunks and tool calls. Write the first version with the plain SDK (Chapters 40 to 42), or turn on tracing (LangSmith, or the framework's debug logging) from the first day, and pin framework versions, because these libraries change their APIs often.

> **Looking ahead:** LLM frameworks are converging on a few ideas: typed state, graphs of steps, durable execution that survives restarts, human approval points and built-in tracing. Expect agent runtimes to look more like workflow engines and less like long chains of prompt templates, and expect the Model Context Protocol (Chapter 42, section 42.11) to become the normal way to plug tools into any framework. To prepare, learn the concepts behind LangGraph (state, nodes, edges, checkpoints) rather than one library's function names.

> **In one line:** LangChain joins models, prompts and tools into chains, LlamaIndex turns documents into queryable indexes, and LangGraph runs stateful workflows as graphs.

## 45.19 Multimodal models

A **multimodal** model works with more than one kind of data: text and images, or text, audio and video. Chapter 39 introduced them and Chapter 40 (section 40.11) sends screenshots to a vision-capable LLM. One older multimodal model is still worth knowing on its own: **CLIP**, which OpenAI released in 2021. CLIP trains an image encoder and a text encoder together so that a photo and its caption get close embeddings. That gives you **zero-shot classification**: write the labels as sentences and pick the closest, with no training.

```python
from PIL import Image
from transformers import pipeline   # pip install transformers torch pillow

classifier = pipeline("zero-shot-image-classification", model="openai/clip-vit-base-patch32")
image = Image.open("upload.jpg")
labels = ["a photo of a medicine box", "a photo of food", "a screenshot of a chat"]
for item in classifier(image, candidate_labels=labels):
    print(f'{item["label"]:<30} {item["score"]:.2f}')
```

The same shared space powers "search photos by sentence": store CLIP image embeddings in pgvector and search them with a CLIP text embedding (Chapter 41).

> **Difference:** **a multimodal embedding model vs a multimodal LLM.** CLIP-style models return vectors, so they are cheap and fast for search and simple sorting, but they cannot explain anything. A multimodal LLM reads an image and writes text: it can read a prescription, describe a scam screenshot or answer questions about a chart, at a much higher cost per call. Use embeddings to filter and route, and the LLM only where understanding is needed.

> **Looking ahead:** Frontier models now take text, images and audio as input in one model, and several can output speech and images as well. Live voice assistants that see through the phone camera already exist as products. Expect "upload a photo or a voice note" to become a normal input in ordinary apps, including support chat, and expect video understanding to get cheaper. To prepare, practise sending images and audio through the APIs in Chapters 40 and 71, and design your data storage and consent screens for media, not only text.

> **In one line:** Multimodal models place different kinds of data in one space or one conversation, so text can search images and a model can read what it sees.

## 45.20 AI ethics and safety in practice

Chapter 43 (sections 43.14 and 43.15) covers responsible AI and security for LLM systems. For the classic models in this chapter, the practical checks are:

Compare error rates across groups (city, gender, campus, language), not only overall accuracy. Collect the fewest features you need and keep health and payment data under the rules that apply to it. Be able to say which features drove a decision, using permutation importance or SHAP values. Let a model flag and a person decide for anything that blocks money, care or education. Check the same numbers again after launch, because data drifts.

A fairness check is a group-by. Here an "at-risk student" model in a school LMS is checked by campus:

```python
import pandas as pd

# Predictions from an "at-risk student" model in a school LMS, with the true outcome
df = pd.DataFrame({
    "campus":    ["city"] * 6 + ["rural"] * 6,
    "flagged":   [1, 0, 1, 0, 0, 1,   1, 1, 1, 1, 0, 1],   # model said "at risk"
    "struggled": [1, 0, 1, 0, 0, 0,   1, 0, 1, 0, 0, 1],   # what really happened
})

def report(g: pd.DataFrame) -> pd.Series:
    tp = ((g.flagged == 1) & (g.struggled == 1)).sum()
    fp = ((g.flagged == 1) & (g.struggled == 0)).sum()
    return pd.Series({
        "flag_rate": g.flagged.mean(),                              # demographic parity
        "recall": tp / max(g.struggled.sum(), 1),                   # equal opportunity
        "false_positive_rate": fp / max((g.struggled == 0).sum(), 1),
    })

print(df.groupby("campus")[["flagged", "struggled"]].apply(report).round(2))
```

```text
        flag_rate  recall  false_positive_rate
campus                                        
city         0.50     1.0                 0.25
rural        0.83     1.0                 0.67
```

Both campuses have perfect recall, so an overall accuracy number would hide the problem. Rural students who were fine were flagged two out of three times, against one in four in the city. If a flag means extra support, that may be acceptable. If it means a warning letter to parents, it is unfair, and the team must fix the features or set thresholds per use.

> **Real-world example:** A **university LMS** could predict which students may fail a course, using quiz scores, logins and late submissions. Before launch the team would run the report above by campus, gender and first language. They would leave out features that stand in for family income, such as home area, unless there is a clear reason to use them. The model would only create a private list for a student adviser, who would offer help. It would never change grades or appear on a transcript, and students would be told how it works.

> **Difference:** **demographic parity vs equal opportunity.** Demographic parity asks that each group is flagged at the same rate. Equal opportunity asks that, among people who truly need the flag, each group is caught at the same rate (equal recall). In general you cannot satisfy every fairness definition at once, so choose the one that matches the harm: if missing a struggling student is the main harm, equal opportunity matters most.

> **In one line:** Ethical ML is measured, not assumed: compare errors by group, explain decisions, protect data and keep a person in charge of serious outcomes.

## 45.21 Which technique for which problem

Use this table as the triage desk from the hospital analogy. Start from the problem, try the first tool, and move to the alternative only when a measured result says you need it.

| Problem | Data | First try | Next step if needed | Section |
|---|---|---|---|---|
| Predict a number (price, ETA) | Table | Gradient boosting | Linear model for explainability | 45.3, 37.8 |
| Yes/no or category | Table | Gradient boosting, logistic regression | Neural network on huge data | 45.2, 45.3 |
| Spam or scam text | Short text | TF-IDF + logistic regression | Fine-tuned transformer or LLM | 37.18, 43 |
| Answer questions from documents | Text | RAG with pgvector | Hybrid search, re-ranking | 41 |
| Group customers | Table | k-means | Hierarchical clustering | 37.17, 45.4 |
| Hotspots on a map | Coordinates | DBSCAN with haversine | HDBSCAN | 45.4 |
| Look at high-dimensional data | Any vectors | PCA | UMAP or t-SNE | 45.5 |
| Find strange events | Table | Isolation Forest | Autoencoder, supervised model | 45.6, 45.10 |
| Recommend items | Interactions | Item-item similarity | Matrix factorisation, two-tower | 45.7 |
| Forecast demand | Time series | Seasonal naive, then lags + boosting | Prophet, deep sequence models | 45.8 |
| Classify images | Images | Transfer learning on a pretrained CNN | Fine-tune a vision transformer | 38.19 |
| Find objects in images | Images, video | Pretrained YOLO | Fine-tuned YOLO | 45.14 |
| Read text in images | Images | Tesseract or EasyOCR | Vision LLM | 45.14 |
| Transcribe speech | Audio | Whisper or an API model | Fine-tuned ASR model | 45.15 |
| Generate images | Text prompt | Hosted image API | Diffusion model you run | 45.12 |
| Learn from connections | Graph | Graph features + boosting | Graph neural network | 45.13 |
| Choose actions over time | Simulator | Rules or heuristics | PPO via Stable-Baselines3 | 45.16 |
| Multi-step task with tools | Text + APIs | Fixed workflow | Agent with LangGraph | 42, 45.18 |

## 45.22 Putting it all together: an ML service for a food delivery app

A food delivery startup asks you for "AI". Triage first, with the table in 45.21:

| Feature | Question type | Technique | Ships in |
|---|---|---|---|
| Flag fake cash-on-delivery orders | Yes/no on a table | CatBoost (45.3) | Version 1 |
| "You may also like" restaurants | Recommend | Item-item similarity (45.7) | Version 1 |
| Rider hotspots each evening | Find structure on a map | DBSCAN (45.4) | Version 2 |
| Orders per area tomorrow | Forecast | Lags + boosting (45.8) | Version 2 |
| Support chat about refunds | Language + tools | LangGraph workflow (45.18) | Version 3 |

Version 1 is a small Python service next to the NestJS backend. The NestJS order service calls it over HTTP, the same way ScamShield's API calls its model in Chapter 37 (section 37.20). It has two files, `train.py` (run nightly) and `main.py` (the API), plus a `models/` folder that the first writes and the second reads. `train.py` uses synthetic data here; in the real service, replace the two data blocks with queries on the orders tables in PostgreSQL.

```python
"""Train the fraud model and the similar-restaurant table; save both to models/."""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from catboost import CatBoostClassifier
from sklearn.metrics import roc_auc_score
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
Path("models").mkdir(exist_ok=True)

# 1. Fraud model: is this order likely to be fake? (load real orders from PostgreSQL)
n = 10_000
orders = pd.DataFrame({
    "total": rng.lognormal(7, 0.6, n).round(),
    "hour": rng.integers(0, 24, n),
    "account_age_days": rng.integers(0, 1_500, n),
    "payment": rng.choice(["cod", "card", "wallet"], n, p=[0.5, 0.3, 0.2]),
    "area": rng.choice(["gulberg", "dha", "johar town", "model town"], n),
})
risk = ((orders.account_age_days < 7) * 1.5 + (orders.payment == "cod") * 0.8
        + (orders.total > 4_000) * 0.7)
orders["fake"] = (rng.random(n) < 1 / (1 + np.exp(-(risk * 2 - 4.5)))).astype(int)

X, y = orders.drop(columns="fake"), orders["fake"]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)
fraud = CatBoostClassifier(iterations=300, depth=5, verbose=0, random_seed=0)
fraud.fit(X_tr, y_tr, cat_features=["payment", "area"])
print("fraud ROC-AUC:", round(roc_auc_score(y_te, fraud.predict_proba(X_te)[:, 1]), 3))
fraud.save_model("models/fraud.cbm")

# 2. Item-item similarity from a users x restaurants "has ordered" matrix
names = ["biryani house", "karahi corner", "pizza point", "burger lab", "chai dhaba"]
taste = rng.integers(0, 2, (300, 2))                 # two hidden taste groups
p = np.column_stack([0.2 + 0.6 * taste[:, 0], 0.2 + 0.6 * taste[:, 0],   # desi
                     0.2 + 0.6 * taste[:, 1], 0.2 + 0.6 * taste[:, 1],   # fast food
                     np.full(300, 0.5)])                                 # chai: everyone
ordered = (rng.random((300, 5)) < p).astype(float)
sim = cosine_similarity(ordered.T)
np.fill_diagonal(sim, 0)                             # never recommend the same place
similar = {name: [[names[j], round(float(sim[i, j]), 2)] for j in sim[i].argsort()[::-1][:2]]
           for i, name in enumerate(names)}
Path("models/similar.json").write_text(json.dumps(similar, indent=2))
print("similar to biryani house:", similar["biryani house"])
```

```text
fraud ROC-AUC: 0.732
similar to biryani house: [['karahi corner', 0.71], ['pizza point', 0.46]]
```

`main.py` loads both files once and exposes two endpoints:

```python
"""FastAPI service that serves the fraud model and the similar-restaurant table."""
import json
from pathlib import Path
from typing import Literal

import pandas as pd
from catboost import CatBoostClassifier
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Delivery ML service")
fraud_model = CatBoostClassifier()
fraud_model.load_model("models/fraud.cbm")           # load once at start-up, not per request
similar = json.loads(Path("models/similar.json").read_text())
REVIEW_THRESHOLD = 0.5                               # set from validation data


class Order(BaseModel):                              # validate input at the trust boundary
    total: float = Field(gt=0, le=500_000)
    hour: int = Field(ge=0, le=23)
    account_age_days: int = Field(ge=0)
    payment: Literal["cod", "card", "wallet"]
    area: str = Field(min_length=1, max_length=50)


@app.post("/fraud-score")
def fraud_score(order: Order) -> dict:
    row = pd.DataFrame([order.model_dump()])         # same column names and order as training
    p = float(fraud_model.predict_proba(row)[0, 1])
    action = "review" if p >= REVIEW_THRESHOLD else "accept"
    return {"probability": round(p, 3), "action": action}


@app.get("/restaurants/{name}/similar")
def similar_restaurants(name: str) -> dict:
    if name not in similar:
        raise HTTPException(status_code=404, detail="unknown restaurant")
    return {"restaurant": name, "similar": similar[name]}
```

```bash
pip install "fastapi[standard]" catboost scikit-learn pandas
python train.py
fastapi dev main.py                          # http://127.0.0.1:8000/docs

curl -X POST http://127.0.0.1:8000/fraud-score -H "Content-Type: application/json" \
  -d '{"total": 6000, "hour": 23, "account_age_days": 1, "payment": "cod", "area": "dha"}'
```

That request returns `{"probability":0.699,"action":"review"}`. The same request with a card payment from an 800-day-old account at lunchtime returns a probability of 0.008 and `"accept"`, and a request with `"hour": 30` is rejected with status 422 before it reaches the model. "Review" does not cancel the order. It asks the restaurant to call the customer before cooking, which is cheap, so a modest threshold is acceptable. Versions 2 and 3 add `/hotspots` (DBSCAN on yesterday's pickups) and a support workflow, each with its own baseline and metric, written in the README before the code.

## Chapter summary

- Choose a technique by the question (predict, find structure, act, create) and then the data type; check whether rules are enough before using any model.
- On tables, compare a linear model with tree ensembles under the same cross-validation. Gradient boosting (XGBoost, LightGBM, CatBoost) is usually the strongest, and CatBoost handles text categories without leaking labels.
- DBSCAN finds dense clusters of any shape and marks noise, which suits map data; hierarchical clustering builds a tree of merges.
- PCA compresses linearly; t-SNE and UMAP draw 2-D maps for looking, where distances and sizes must not be read literally.
- Isolation Forest and LOF score anomalies without labels; choose the alert threshold from review capacity.
- Recommenders find candidates by behaviour (collaborative filtering, matrix factorisation), content or embeddings, then rank them; heavy similarity work is done offline.
- Time-series models must only see the past: shifted lag features, time-ordered validation and a seasonal naive baseline.
- Neural network families match data shapes: MLPs for vectors, CNNs for grids, transformers for sequences, GNNs for graphs; autoencoders, GANs and diffusion models generate or rebuild data.
- Computer vision uses OpenCV for pixel work, YOLO for detection and segmentation, and OCR for text; Ultralytics is AGPL-licensed.
- Audio is turned into spectrograms; Whisper handles speech-to-text, including Urdu.
- Reinforcement learning learns a policy from rewards: Q-learning for small discrete problems, policy gradients and PPO for larger ones, and RLHF for LLMs.
- Keras hides the training loop behind `fit`; PyTorch lets you write it. LangChain chains components, LlamaIndex indexes documents and LangGraph runs stateful workflows.
- Ethics is measured: compare error rates by group, explain decisions, protect data and keep a person in charge of serious outcomes.

## Key terms

| Term | Simple meaning |
|---|---|
| Gradient boosting | A model made of many small trees, each fixing the errors of the previous ones |
| Ordered target statistics | CatBoost's way of encoding categories using only earlier rows, so labels do not leak |
| DBSCAN | Clustering that groups dense areas and labels isolated points as noise |
| t-SNE / UMAP | Methods that draw high-dimensional data in 2-D while keeping neighbours close |
| Isolation Forest | Anomaly detector that isolates odd points with few random splits |
| Collaborative filtering | Recommending from who-did-what data, without item details |
| Matrix factorisation | Learning short taste vectors for users and items whose dot products match ratings |
| Lag feature | A past value of a time series placed in the current row |
| Autoencoder | A network that rebuilds its input through a small bottleneck |
| GAN | A generator and a discriminator trained against each other |
| Diffusion model | A model that generates data by removing noise step by step |
| Message passing | GNN step where each node updates itself from its neighbours' vectors |
| Object detection | Finding each object in an image with a box, label and confidence |
| OCR | Turning text in an image into strings |
| Spectrogram | A time-by-frequency grid that shows the strength of each frequency over time |
| Policy | In RL, the rule that chooses an action in each state |
| Q-learning | RL method that learns a table of the expected future reward of each action in each state |
| Policy gradient | RL method that directly makes rewarding actions more likely |
| Runnable | In LangChain, any component with `invoke`, `batch` and `stream` that can be joined with `\|` |
| Checkpointer | In LangGraph, the store that saves workflow state after each step |
| Equal opportunity | Fairness goal: equal recall across groups |

## Exercises

1. Run the supervised comparison in 45.2 on `load_wine` from scikit-learn, using `scoring="f1_macro"`. Which models change position, and are the gaps larger than the "±" values?
2. In the fraud example in 45.3, add `eval_set` and `early_stopping_rounds=50` to CatBoost with a separate validation split. How many trees does it keep?
3. Replace CatBoost's categorical handling with one-hot encoding of `city` and `channel` for LightGBM. Compare ROC-AUC and training time.
4. Change `eps` in the pickup-hotspot example to 100 m and 600 m. Describe what happens to the hotspots and the noise count, and explain why.
5. In the anomaly example, remove `contamination` and choose a threshold on `score_samples` that flags exactly the four odd rows. Then add 20 more normal rows and check whether the threshold still works.
6. Extend the item-item recommender in 45.7 so it never recommends items in the same category as the last purchase (add a category for each item).
7. Add a "Ramadan" flag and a holiday flag to the time-series example and measure whether they improve MAE over the seasonal naive baseline.
8. Turn the autoencoder in 45.10 into a detector: compute the 99th percentile of errors on a clean validation set and report how many of 100 new weird rows it catches.
9. Change the GAN in 45.11 to learn the two-group data from the diffusion example. Does it produce both groups? Try two learning rates and report what you see.
10. Train Q-learning on FrozenLake with `is_slippery=True`. How many wins out of 100 do you get, and how does the learned route differ?
11. Replace the `classify` node in the LangGraph example with an LLM call that returns a structured category, add a `human` approval step for refunds over Rs 5,000 using a checkpointer, and test it with three messages.
12. Add a `/hotspots` endpoint to the service in 45.22 that runs DBSCAN on a list of pickup points sent in the request body, with input validation and a test.

## Interview questions

> **Interview:** You get a tabular dataset with 200,000 rows and a mix of numeric and categorical columns. Which model do you try first and why?

I start with a simple baseline, logistic or linear regression with proper encoding, so I know what "good" means. Then I try gradient boosting, usually LightGBM for speed or CatBoost if there are many high-cardinality categorical columns, because boosted trees handle non-linear effects, interactions, missing values and unscaled features well and are the most reliable winners on tabular data. I compare them under the same cross-validation with a metric chosen for the business cost, use a validation set with early stopping instead of tuning on the test set, and only consider neural networks if the data is very large or includes text or images.

> **Interview:** When would you use DBSCAN instead of k-means?

When clusters have irregular shapes, when the number of clusters is unknown, or when the data has real noise that should not be forced into a cluster. Map points are the classic case: pickup hotspots follow roads and buildings, and most home pickups are noise. DBSCAN needs a distance threshold `eps` and a minimum neighbour count instead of k. Its weaknesses are sensitivity to `eps`, the need for scaled features or a meaningful distance such as haversine metres, and trouble with clusters of very different densities, where HDBSCAN is better.

> **Interview:** How do collaborative filtering and content-based recommendation differ, and how do you handle cold start?

Collaborative filtering uses interaction data only, recommending items that similar users interacted with, so it finds non-obvious links but knows nothing about a new item or new user. Content-based filtering compares item features or embeddings, so it works for new items immediately but tends to recommend more of the same. For cold start I use content-based or embedding similarity for new items, popularity by location or segment for new users, and a few onboarding questions if the product allows. In production I combine sources into a candidate set and rank it with a supervised model, then judge the system with an A/B test, not only offline accuracy.

> **Interview:** How do you validate a time-series forecasting model?

I split by time, never randomly: train on earlier data and test on the following window, repeated over several windows with something like `TimeSeriesSplit`. Every feature must use only information available at prediction time, so lags and rolling windows are shifted, and I check this by hand on a few rows. I always compare with naive baselines such as "same day last week", because a model that cannot beat them is not useful. I also make sure the forecast horizon in testing matches how the forecast will be used, for example a week ahead without yesterday's real value.

> **Interview:** Explain how a GAN is trained and why it is difficult.

A GAN has a generator that turns random noise into samples and a discriminator that classifies samples as real or fake. They are trained in turns: the discriminator learns to separate real from generated samples, then the generator is updated to make the discriminator call its samples real. It is difficult because it is a two-player game rather than minimising one loss: if one side gets too strong, the other stops learning, losses do not show quality clearly, and the generator can collapse to a narrow set of outputs. Practitioners use careful learning rates, Adam with a lower beta1, normalisation tricks and sample-quality metrics such as FID, and for images many teams now use diffusion models instead.

> **Interview:** How does a diffusion model generate an image?

During training, real images are mixed with a known amount of Gaussian noise at a random step, and a network learns to predict that noise given the noisy image, the step number and usually a text embedding. To generate, you start from pure noise and repeatedly use the network to estimate and remove a little noise, step by step, until a clean image remains. Latent diffusion does this in a compressed space produced by a VAE, which makes it much cheaper. The trade-off is slow sampling, because each step is a full network call, which is why distilled models and better samplers aim for very few steps.

> **Interview:** What is the difference between Q-learning and policy gradient methods?

Q-learning is value-based: it learns the expected future reward of each action in each state with the Bellman update and acts by choosing the highest value, usually with epsilon-greedy exploration. It suits discrete actions; DQN extends it to large state spaces with a neural network. Policy gradient methods learn the action probabilities directly and increase the probability of actions that led to high returns, which handles continuous actions and random strategies. Plain REINFORCE is noisy, so practical methods such as PPO add a learned value function as a critic and limit how far each update moves the policy. PPO is also the algorithm classically used in RLHF for LLMs.

> **Interview:** How would you check a model for unfair outcomes before launch?

I would agree with the product owner on which groups matter and which harm is worst, then compute metrics per group on a held-out set: flag rate, recall, false positive rate and calibration. Overall accuracy can hide a group with far more false positives, as in a student-risk model that over-flags one campus. Depending on the harm I would target equal opportunity or similar false positive rates, remove or question features that stand in for protected traits, adjust thresholds if justified, and keep a human reviewer for serious decisions. The same report runs again in monitoring after launch, because drift can create unfairness later.

> **Interview:** When would you use LangGraph instead of a simple loop with the OpenAI SDK?

For a short, single-purpose feature, a plain SDK call or a small hand-written tool loop is easier to read, test and debug. I would choose LangGraph when the workflow has several branches, loops or retries, needs to pause for human approval and resume later, must survive process restarts, or needs per-thread saved state. Its explicit state, nodes, edges and checkpointers make those behaviours testable. Either way I keep prompts, retrieval and tools in code I understand, pin versions and turn on tracing from the start.
