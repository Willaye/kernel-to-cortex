# Chapter 39: NLP, Transformers and Large Language Models

In Chapter 38 (Deep Learning and Neural Networks) you trained a small network that read scam messages as a bag of word embeddings. It worked for short SMS, but it had no idea that "do **not** send your PIN" and "send your PIN" mean opposite things, and it could not write a single sentence of explanation. The models behind ChatGPT, Claude and Gemini do both. They are still neural networks trained with the same loss and the same optimisers, but they use one particular architecture, the **transformer**, and they are trained on a huge amount of text.

You will call these models through an API in Chapter 40, give them your own data in Chapter 41 and let them use tools in Chapter 42. Every one of those chapters makes more sense when you know what happens inside. Why does an Urdu message cost three or four times more than the same message in English? Why does the model invent a court case or a medicine dose? Why does a longer chat get slower and more expensive with every turn? Why does temperature 0 still not give exactly the same answer every time? The answers come from tokenisation, attention, training and sampling, and this chapter explains each of them.

We start with how text becomes numbers: tokens, byte-pair encoding and word embeddings. Then we build attention by hand in NumPy, turn it into multi-head attention in PyTorch and assemble a tiny GPT-style model that you can train on a laptop in seconds. After that we look at how real LLMs are trained and how they generate text, why they hallucinate, which model families exist today, and how to run open models on your own machine with Hugging Face and Ollama.

**What you will learn in this chapter**

- What natural language processing is and why language is hard for computers
- Tokenisation: words, characters, subwords, BPE, WordPiece and SentencePiece, with a BPE trainer you write yourself
- Tokens and cost, and why Urdu text uses more tokens than English, measured with `tiktoken`
- Word embeddings (word2vec, GloVe) and contextual embeddings
- Sequence-to-sequence models and the attention idea that fixed them
- Scaled dot-product attention and multi-head attention, in NumPy and PyTorch
- The full transformer: positional encoding, feed-forward layers, residuals, layer norm, encoders and decoders
- A mini GPT decoder in PyTorch, trained end to end
- BERT vs GPT vs T5 families
- How LLMs are trained: pre-training, scaling laws, instruction tuning, RLHF, RLAIF and DPO
- Inference: greedy decoding, temperature, top-k, top-p, beam search, context windows and the KV cache
- Why LLMs hallucinate and what reduces it
- Model families today, multimodal models, and small vs large models
- Hugging Face: the Hub, `transformers`, pipelines, `AutoTokenizer`, `AutoModelForCausalLM` and `datasets`
- Running models locally with Ollama and llama.cpp, quantisation and GGUF
- The real costs and limits of LLMs

> **Analogy:** Throughout this chapter, picture an LLM as **a very well-read apprentice who plays one game: guess the next word**. First she reads a huge library, covering the next word of every sentence and guessing it, millions of times (pre-training). Then a mentor shows her thousands of good question-and-answer pairs, so she learns to be a helpful assistant instead of a book-continuer (instruction tuning). Then the mentor ranks her answers, and she learns which kinds people prefer (RLHF). When you ask her something, she still only guesses one word at a time, and she never checks a book while answering. Everything good and bad about LLMs follows from this picture.

## 39.1 What NLP is and why language is hard

**Natural language processing** (NLP) is the part of AI that deals with human language: reading it, classifying it, translating it, summarising it and generating it. Spam filters, Google Translate, voice assistants, search engines and ScamShield AI are all NLP systems.

Language is hard for computers for several reasons:

- **Ambiguity.** "Bank" is a river edge or a money institution. "I saw the man with the telescope" has two meanings.
- **Context.** "It" in "The pharmacy closed because it ran out of stock" refers to the pharmacy. You only know that from the rest of the sentence.
- **Word order.** "Do not send your PIN" and "send your PIN, do not wait" contain almost the same words.
- **Variety.** People write in Urdu script, Roman Urdu, English and a mix of all three in one message, with spelling mistakes and emojis.
- **World knowledge.** "JazzCash will never ask for your PIN" only helps if you know what JazzCash is.

### Three eras of NLP

```text
 1950s to 1980s           1990s to 2012              2013 onward
 RULES                    STATISTICS                 NEURAL NETWORKS
 ──────────────────       ──────────────────────     ──────────────────────
 Hand-written grammars    Count words and pairs      Learn vectors for words
 and pattern rules        (n-grams), TF-IDF,         (word2vec), then read
 (ELIZA, early machine    naive Bayes, logistic      whole texts with RNNs,
 translation)             regression (Chapter 37)    then transformers and LLMs

 Breaks on anything       Needs hand-made features,  Learns features itself,
 the rule writer did      ignores word order         needs a lot of data and
 not imagine              beyond a few words         compute
```

You already built the middle era in Chapter 37: TF-IDF plus logistic regression is a strong statistical NLP baseline, and it is still a good first model for ScamShield AI. This chapter is about the third era.

| Task | Input | Output | Example in your projects |
|---|---|---|---|
| Classification | Text | One label | ScamShield: scam, suspicious or safe |
| Named entity recognition | Text | Labels for spans | Find phone numbers, bank names, amounts in an SMS |
| Translation | Text in language A | Text in language B | Urdu explanation for an English scam |
| Summarisation | Long text | Short text | Summarise a BloodBridge request thread for a hospital |
| Question answering | Question + documents | Answer | Pillpoint medicine leaflet chatbot (Chapter 41) |
| Generation | Prompt | New text | "Explain why this message is a scam" |

> **From the past:** In 1966 **Joseph Weizenbaum** at MIT published **ELIZA**, a program that held typed conversations. Its best-known script, DOCTOR, imitated a psychotherapist: it found keywords in what you typed and turned your sentence back into a question ("I am sad" became something like "Why do you say you are sad?"). There was no understanding at all, only pattern rules. Even so, people opened up to it, and Weizenbaum later wrote that his own secretary, who had watched him build it, asked him to leave the room so she could talk to it in private. He was disturbed by how quickly people trusted a machine that understood nothing, and he became a lifelong critic of that trust. The lesson for you: fluent text creates trust, whether or not anything behind it is correct. Modern LLMs are vastly more capable than ELIZA, which makes this lesson more important, not less, when you show their output to ScamShield users.

> **In one line:** NLP turns human language into something a computer can classify, transform or generate, and it moved from hand-written rules to statistics to neural networks.

## 39.2 Text processing and tokenisation

A neural network only accepts numbers. **Tokenisation** is the step that cuts text into pieces called **tokens** and gives each piece an integer **ID** from a fixed **vocabulary**. The model never sees letters. It sees a list of IDs such as `[13052, 634, 47852, 1954, 13]`.

```text
 "Send your PIN now."
        │
        ▼  tokenizer (fixed rules + vocabulary)
 ["Send", " your", " PIN", " now", "."]
        │
        ▼  look up each piece in the vocabulary
 [13052,  634,    47852,  1954,   13]
        │
        ▼  embedding table (one learned vector per ID)
 five vectors of, say, 4,096 numbers each  ──►  the transformer
```

### Words, characters or something in between

There are three basic choices for what a token is.

| Token unit | Example for "unbanked" | Vocabulary size | Problem |
|---|---|---|---|
| Word | `["unbanked"]` | Hundreds of thousands, still incomplete | Any new word, typo or name is unknown (`[UNK]`) |
| Character | `["u","n","b","a","n","k","e","d"]` | Small (a few hundred) | Sequences become very long; each token means little |
| Subword | `["un", "bank", "ed"]` | Tens of thousands to about 200,000 | Needs a learned merge table, but works for any text |

Word-level tokenisers were common in the statistical era. They fail on exactly the text ScamShield sees: "JazzCa$h", "inaam", "0300-1234567", "bhejein", new slang. Character-level models handle anything but must process very long sequences, which is slow for attention (section 39.7). **Subword** tokenisation is the compromise every modern LLM uses: common words become one token, rare words are split into familiar pieces, and nothing is ever unknown.

> **The problem it solved:** Neural translation systems around 2015 used word vocabularies of a fixed size, often tens of thousands of words. Every rare word, name or compound became an "unknown" token, so translations of names and technical terms were broken. In 2016 **Rico Sennrich, Barry Haddow and Alexandra Birch** at the University of Edinburgh published "Neural Machine Translation of Rare Words with Subword Units". They adapted **byte-pair encoding** (BPE), a data compression method that Philip Gage had described in 1994, so that it learned a vocabulary of word pieces from the training text. Rare words were split into known pieces instead of being lost. GPT-2 and most later LLMs used a byte-level version of the same idea.

### Before tokenising: normalisation

Many tokenisers first **normalise** the text: they may convert Unicode to one standard form (NFC or NFKC, see Chapter 1 for Unicode and UTF-8), collapse odd whitespace or, in older models, lowercase everything. Modern LLM tokenisers keep case and punctuation, because "PIN" and "pin" can mean different things and because the model must be able to write them back exactly.

> **Common mistake:** Cleaning text aggressively before sending it to an LLM, the way you would for TF-IDF: lowercasing, removing punctuation and stripping emojis or Urdu diacritics. For a modern LLM this throws away information the model was trained to use, such as capital letters in "URGENT" or the "!!!" that scammers love. Send the text as the user wrote it. Only remove things that are truly noise for your task, such as HTML tags from a scraped page.

> **In one line:** Tokenisation cuts text into subword pieces with integer IDs, so any text, in any language, becomes a sequence of numbers from a fixed vocabulary.

## 39.3 Byte-pair encoding: training a tokenizer yourself

**Byte-pair encoding** learns its vocabulary from data with a very simple loop:

1. Start with every word split into single characters.
2. Count every pair of neighbouring symbols across the whole corpus.
3. Merge the most frequent pair into one new symbol and record the merge.
4. Repeat until the vocabulary reaches the size you want.

To tokenise new text, you apply the recorded merges in the same order. Here is a complete BPE trainer in plain Python.

```python
from collections import Counter


def get_pair_counts(words: dict[tuple[str, ...], int]) -> Counter:
    """Count how often each pair of neighbouring symbols appears."""
    pairs = Counter()
    for symbols, freq in words.items():
        for a, b in zip(symbols, symbols[1:]):
            pairs[(a, b)] += freq
    return pairs


def merge_pair(words: dict, pair: tuple[str, str]) -> dict:
    """Replace every occurrence of `pair` with one joined symbol."""
    merged = {}
    for symbols, freq in words.items():
        out, i = [], 0
        while i < len(symbols):
            if i < len(symbols) - 1 and (symbols[i], symbols[i + 1]) == pair:
                out.append(symbols[i] + symbols[i + 1])
                i += 2
            else:
                out.append(symbols[i])
                i += 1
        merged[tuple(out)] = freq
    return merged


corpus = "bank bank banking bankers send sending sender pin pins".split()
words = Counter(tuple(w) + ("</w>",) for w in corpus)   # characters + end-of-word mark

merges = []
for step in range(8):
    pairs = get_pair_counts(words)
    best, count = pairs.most_common(1)[0]
    words = merge_pair(words, best)
    merges.append(best)
    print(f"merge {step + 1}: {best[0]!r} + {best[1]!r} (seen {count}x)")

print()
for symbols in words:
    print(" ".join(symbols))


def encode(word: str, merges: list[tuple[str, str]]) -> list[str]:
    """Tokenise a new word by applying the learned merges in order."""
    symbols = {tuple(word) + ("</w>",): 1}
    for pair in merges:
        symbols = merge_pair(symbols, pair)
    return list(next(iter(symbols)))


print()
print(encode("banks", merges))     # a word never seen in training
print(encode("spin", merges))
```

```text
merge 1: 'b' + 'a' (seen 4x)
merge 2: 'ba' + 'n' (seen 4x)
merge 3: 'ban' + 'k' (seen 4x)
merge 4: 'i' + 'n' (seen 4x)
merge 5: 's' + 'e' (seen 3x)
merge 6: 'se' + 'n' (seen 3x)
merge 7: 'sen' + 'd' (seen 3x)
merge 8: 'bank' + '</w>' (seen 2x)

bank</w>
bank in g </w>
bank e r s </w>
send </w>
send in g </w>
send e r </w>
p in </w>
p in s </w>

['bank', 's', '</w>']
['s', 'p', 'in', '</w>']
```

After eight merges, "bank" and "send" are single tokens and "in" is a reusable piece. "banks" was never in the corpus, yet it is tokenised sensibly as `bank` + `s`. A real tokenizer runs the same loop for tens of thousands of merges over gigabytes of text. More merges mean a bigger vocabulary and shorter sequences.

### Byte-level BPE and the other algorithms

**Byte-level BPE** starts from the 256 possible bytes of UTF-8 instead of characters. Every possible string is a sequence of bytes, so the tokenizer can encode any text, emoji or binary junk without an "unknown" token. GPT-2 introduced this for GPT models, and OpenAI's `tiktoken` encodings work the same way.

| Algorithm | How it builds the vocabulary | Used by (examples) |
|---|---|---|
| BPE / byte-level BPE | Merge the most frequent pair, repeatedly | GPT family, Llama 3 and many other LLMs |
| Unigram (SentencePiece) | Start big, remove pieces that matter least | T5 and many multilingual models |

**SentencePiece** is a library from Google that treats the input as a raw stream (spaces included, often shown as `▁`) and can train either BPE or Unigram models. It is popular for multilingual models because it does not assume that spaces separate words.

> **Difference:** **BPE vs WordPiece vs Unigram.** All three produce subword vocabularies and all three tokenise unseen words into known pieces. BPE merges whichever pair is most frequent. WordPiece merges whichever pair best improves a language-model score, and marks word continuations with `##` (as in `bank`, `##ing`). Unigram starts with a large candidate vocabulary and prunes it, and can choose between several possible splits. You almost never choose one yourself: you use whatever tokenizer the model was trained with.

> **Common mistake:** Using one model's tokenizer to prepare input for another model, or to count tokens for another provider. A Llama tokenizer, a BERT tokenizer and OpenAI's `o200k_base` give different IDs and different counts for the same text. Feeding a model IDs from the wrong tokenizer produces nonsense, and counting with the wrong one gives wrong cost estimates. Always load the tokenizer that belongs to the model.

> **From the past:** In early 2023 two researchers, **Jessica Rumbelow** and **Matthew Watkins**, published their findings about strange tokens in the vocabulary used by GPT-2 and GPT-3, with names such as " SolidGoldMagikarp". When ChatGPT was asked to repeat these tokens, it often refused, repeated a different word or replied with something unrelated. The best explanation was a mismatch between two datasets. The tokenizer had been built on text in which these strings were common (many appeared to be usernames from a Reddit community), so each got its own token. The model itself then saw those tokens almost never during training, so their embeddings stayed close to their random starting values. The lesson for you: the tokenizer is a separate, trained component with its own data and its own failure modes, and odd model behaviour on unusual strings (codes, usernames, rare scripts) can come from the tokenizer, not the network.

> **In one line:** BPE builds a vocabulary by repeatedly merging the most frequent neighbouring pieces, so common words become single tokens and rare words split into known parts.

## 39.4 Tokens, cost and Urdu

Tokens are the unit of everything in an LLM: the context window is measured in tokens, speed is measured in tokens per second and API prices are per million tokens (Chapter 40). So you must be able to count them. For OpenAI models, the `tiktoken` library contains the real encodings.

```bash
pip install tiktoken
```

```python
import tiktoken

texts = {
    "English": "Your bank account will be blocked. Send your PIN now.",
    "Roman Urdu": "Aap ka bank account band ho jayega. Abhi apna PIN bhejein.",
    "Urdu script": "آپ کا بینک اکاؤنٹ بند ہو جائے گا۔ ابھی اپنا پن بھیجیں۔",
}

for name in ["cl100k_base", "o200k_base"]:      # older and newer OpenAI encodings
    enc = tiktoken.get_encoding(name)
    print(name)
    for label, text in texts.items():
        ids = enc.encode(text)
        print(f"  {label:<12} chars={len(text):>3} tokens={len(ids):>3}")

enc = tiktoken.get_encoding("o200k_base")
ids = enc.encode("Send your PIN now.")
print(ids)
print([enc.decode([i]) for i in ids])           # see each piece
print(enc.n_vocab)                              # vocabulary size
print(tiktoken.encoding_for_model("gpt-4o").name)
```

```text
cl100k_base
  English      chars= 53 tokens= 12
  Roman Urdu   chars= 58 tokens= 21
  Urdu script  chars= 54 tokens= 53
o200k_base
  English      chars= 53 tokens= 12
  Roman Urdu   chars= 58 tokens= 19
  Urdu script  chars= 54 tokens= 19
[13052, 634, 47852, 1954, 13]
['Send', ' your', ' PIN', ' now', '.']
200019
o200k_base
```

These are real counts from `tiktoken` for one short message, so treat them as an illustration, not a law. Three things stand out:

1. **Spaces belong to tokens.** The token is `" your"` with its leading space, not `"your"`. That is why "PIN" at the start of a line and " PIN" in the middle of a sentence can be different tokens.
2. **The older encoding was very unfair to Urdu script.** With `cl100k_base`, the Urdu sentence took 53 tokens, about one per character and more than four times the English sentence. Its training text was mostly English, so few Urdu merges were learned.
3. **The newer, larger vocabulary closes much of the gap.** With `o200k_base` (about 200,000 tokens), the same Urdu sentence takes 19 tokens. Roman Urdu still costs more than English, because words like "bhejein" are split into several pieces.

> **Key idea:** A token is not a word and not a character. For English, a rough rule is about four characters or three quarters of a word per token. For Urdu, Roman Urdu and many other languages the ratio is worse and depends heavily on the tokenizer, so always measure with the real tokenizer instead of using the English rule.

### Why the count matters

More tokens for the same meaning means four separate costs for your users:

- **Money:** you pay per input and output token.
- **Speed:** the model generates one token at a time, so a reply that needs more tokens takes longer.
- **Context:** more tokens per message means fewer messages fit in the context window.
- **Quality:** a language that is split into many tiny pieces was usually rarer in training, and models are often weaker in it.

> **Real-world example:** **ScamShield AI** explains verdicts in the user's language. Before launch, run your real test set (say 200 Urdu-script, 200 Roman Urdu and 200 English messages) through the tokenizer of the model you plan to use, and record average input tokens per language and the tokens of a typical explanation. If Urdu explanations cost twice as much as English ones, you can plan for it: keep explanations short, cache verdicts for viral messages, and set `max_output_tokens` per language. Do this with the tokenizer of the exact model, because a newer encoding can change the numbers a lot, as the table above shows.

> **Difference:** **characters vs tokens vs words.** Characters are what the user typed and what your database column limit counts. Words are what people count. Tokens are what the model reads, what the context window limits and what you pay for. A 160-character SMS might be 35 tokens in English and twice that in another script. Validate input length in characters in your API (cheap and predictable), and budget cost and context in tokens.

> **Common mistake:** Counting tokens for a chat request by encoding only the user's text. The real input also contains your instructions, earlier messages, tool definitions and special formatting tokens the provider adds around each message. The API response reports the true `usage` numbers; log them per request (Chapter 40) instead of trusting your own estimate.

> **Looking ahead:** Tokenizers have become larger and more multilingual, as the jump from about 100,000 to about 200,000 tokens in OpenAI's encodings shows, and research groups are experimenting with models that read raw bytes and group them dynamically instead of using a fixed vocabulary. Expect the "language tax" on Urdu and other non-English scripts to keep shrinking, though probably not to vanish soon, because training data is still mostly English. What to learn now: how to measure tokens per language for your own data, so you can re-measure in minutes whenever you change model.

> **In one line:** Tokens are the unit of cost, speed and context in an LLM, and the same meaning can cost several times more tokens in Urdu than in English depending on the tokenizer.

## 39.5 Word embeddings: word2vec and GloVe

A token ID such as 47852 is just a name. The model needs a representation in which related tokens are close together. Chapter 38 introduced **embeddings**: short, dense, learned vectors. This section shows where good word vectors come from.

> **The problem it solved:** Early NLP treated each word as an unrelated symbol, so a model that learned something about "PIN" learned nothing about "OTP" or "password". The British linguist **J. R. Firth** summed up an older idea in 1957: "You shall know a word by the company it keeps." This is the **distributional hypothesis**: words that appear in similar contexts have similar meanings. In 2013 **Tomas Mikolov** and colleagues at Google released **word2vec**, which learned word vectors from billions of words of text with a very cheap training task, fast enough for ordinary machines. In 2014 **Jeffrey Pennington, Richard Socher and Christopher Manning** at Stanford released **GloVe**, which learned vectors from global word co-occurrence counts. Pre-trained word vectors became a standard first layer for NLP models for several years.

### How word2vec learns

word2vec trains a tiny network on a fake task. In the **skip-gram** version, the network sees one word and must predict the words around it. In the **CBOW** (continuous bag of words) version, it sees the surrounding words and must predict the middle one. Nobody cares about the predictions. The useful by-product is the embedding table: to predict similar neighbours, similar words must get similar vectors.

```text
 Sentence: "never share your PIN with anyone"
 Window size 2, centre word "PIN"

          share   your  [PIN]  with   anyone
            ▲      ▲      │      ▲      ▲
            └──────┴──────┼──────┴──────┘
                          │
       skip-gram: given "PIN", predict each neighbour
       CBOW:      given the neighbours, predict "PIN"

 After training on billions of sentences, "PIN", "OTP" and
 "password" have similar neighbours, so they get similar vectors.
```

**GloVe** reaches a similar result differently: it first counts how often each pair of words appears near each other in the whole corpus, then fits vectors whose dot products match the logarithm of those counts.

### Similarity and analogies in NumPy

Real word vectors have 100 to 300 dimensions and no human-readable meaning per dimension. To see the maths clearly, here are hand-made five-dimensional vectors where each dimension has a label.

```python
import numpy as np

vectors = {   # hand-made 5-dim vectors: [money, security, royalty, male, female]
    "bank":  np.array([0.9, 0.3, 0.0, 0.0, 0.0]),
    "loan":  np.array([0.8, 0.1, 0.0, 0.0, 0.0]),
    "pin":   np.array([0.4, 0.9, 0.0, 0.0, 0.0]),
    "otp":   np.array([0.3, 0.95, 0.0, 0.0, 0.0]),
    "king":  np.array([0.2, 0.0, 0.9, 0.8, 0.0]),
    "queen": np.array([0.2, 0.0, 0.9, 0.0, 0.8]),
    "man":   np.array([0.0, 0.0, 0.0, 0.8, 0.0]),
    "woman": np.array([0.0, 0.0, 0.0, 0.0, 0.8]),
}


def cosine(a: np.ndarray, b: np.ndarray) -> float:
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))


def most_similar(query: np.ndarray, exclude: set[str], k: int = 3):
    scores = [(w, round(cosine(query, v), 3)) for w, v in vectors.items() if w not in exclude]
    return sorted(scores, key=lambda s: s[1], reverse=True)[:k]


print(round(cosine(vectors["pin"], vectors["otp"]), 3))
print(round(cosine(vectors["pin"], vectors["queen"]), 3))
print(most_similar(vectors["otp"], exclude={"otp"}))

target = vectors["king"] - vectors["man"] + vectors["woman"]   # the famous analogy
print(most_similar(target, exclude={"king", "man", "woman"}, k=1))
```

```text
0.994
0.067
[('pin', 0.994), ('bank', 0.587), ('loan', 0.417)]
[('queen', 1.0)]
```

Cosine similarity (Chapter 36) measures the angle between two vectors: close to 1 means "pointing the same way". The analogy works because the difference `king - man` captures "royalty without maleness", and adding `woman` lands near `queen`. With real word2vec vectors this analogy works approximately, not perfectly, and many other analogies fail. It became famous because it showed that directions in the vector space can carry meaning.

> **Try it:** Install `gensim` with `pip install gensim`, then load small pre-trained GloVe vectors with `import gensim.downloader as api` and `wv = api.load("glove-wiki-gigaword-50")` (a download of tens of megabytes). Run `wv.most_similar("bank")` and `wv.most_similar(positive=["king", "woman"], negative=["man"])`, and try a few words from your own projects, such as "pharmacy", "donor" and "fraud".

### The big limit: one vector per word

word2vec and GloVe give each word **one fixed vector**, whatever the sentence. "Bank" in "river bank" and "bank account" gets the same vector, which is an average of both meanings. A model also cannot tell from these vectors alone that "not" changes the meaning of the next word. Fixing this needs vectors that depend on context.

> **Difference:** **static vs contextual embeddings.** A static embedding (word2vec, GloVe, an `nn.Embedding` row) is one fixed vector per word or token, looked up from a table. A contextual embedding is the vector a model produces for a token **after** reading the whole sentence, so "bank" gets different vectors in "river bank" and "bank account". Every transformer starts with a static token embedding table and turns those vectors into contextual ones layer by layer. The sentence embeddings you will use for search in Chapter 41 are built from contextual vectors.

> **From the past:** In 2016 **Tolga Bolukbasi** and colleagues from Boston University and Microsoft Research published a paper whose title quoted an analogy they had found in word2vec vectors trained on Google News articles: "Man is to Computer Programmer as Woman is to Homemaker?" The same vector arithmetic that produced king and queen also produced gender stereotypes for jobs, because the vectors had learned exactly the patterns present in the news text. The authors proposed ways to reduce this bias, and later research showed that bias is hard to remove completely. The lesson for you: embeddings learn whatever is in the data, including its prejudices, and every model built on them inherits it. If ScamShield AI's model learns that messages in one dialect are more often scams, it may flag honest users unfairly, so check error rates per language and per group (Chapter 43).

> **In one line:** Word embeddings place words in a vector space where similar contexts mean nearby vectors, and contextual embeddings go further by giving each word a vector that depends on its sentence.

## 39.6 Sequence-to-sequence models and the bottleneck

Many tasks turn one sequence into another: translation, summarisation, "explain this SMS". A **sequence-to-sequence** (seq2seq) model does exactly that.

> **The problem it solved:** Before 2014, machine translation systems were long pipelines of separately built parts: phrase tables, reordering models and language models. In 2014 **Ilya Sutskever, Oriol Vinyals and Quoc Le** at Google showed that one network could do the whole job: an LSTM **encoder** read the source sentence into a vector and an LSTM **decoder** generated the translation from it, trained end to end. In the same year **Dzmitry Bahdanau, Kyunghyun Cho and Yoshua Bengio** published a paper that added **attention**, which let the decoder look back at every word of the source sentence instead of relying on one vector. Attention turned out to be the most important idea, and the transformer later kept attention and dropped the recurrence.

### The encoder-decoder idea

```text
 SEQ2SEQ WITHOUT ATTENTION

 encoder (reads)                          decoder (writes)
 ┌────┐  ┌────┐  ┌────┐  ┌────┐           ┌────┐  ┌────┐  ┌────┐
 │LSTM│─►│LSTM│─►│LSTM│─►│LSTM│──► c ───► │LSTM│─►│LSTM│─►│LSTM│
 └────┘  └────┘  └────┘  └────┘    │      └────┘  └────┘  └────┘
   ▲       ▲       ▲       ▲       │        │       │       │
  aap     ka     account  band     │       your  account  will
                                   │
              one fixed-size vector must hold the WHOLE sentence
```

The single vector `c` in the middle is a **bottleneck**. A short sentence fits; a 60-word paragraph does not, and quality drops as inputs get longer.

### Attention removes the bottleneck

With attention, the decoder keeps access to **every** encoder state. At each output step it computes a score for each input position ("how relevant is this input word to the word I am writing now?"), turns the scores into weights with softmax, and takes a weighted average of the encoder states. When it writes "account", most of the weight goes to "account" in the input; when it writes "blocked", most goes to "band ho jayega".

```text
 SEQ2SEQ WITH ATTENTION (one decoder step)

 encoder states:   h1(aap)  h2(ka)  h3(account)  h4(band)
 weights:           0.05     0.05      0.10        0.80
                      └────────┴────────┴───────────┘
                                   │ weighted sum
                                   ▼
 decoder, writing the word "blocked": uses mostly h4
```

> **Analogy:** Seq2seq without attention is a translator who listens to a whole speech, closes her eyes and must translate from memory. Seq2seq with attention is the same translator with the full transcript in front of her, glancing at the relevant line for every sentence she speaks.

> **Difference:** **encoder vs decoder.** An encoder reads the whole input and produces a vector for each position; it can look in both directions, so every word sees every other word. A decoder generates output one token at a time and may only look at tokens it has already produced (and, in an encoder-decoder model, at the encoder's outputs). Classifiers need only an encoder, chatbots need only a decoder, and translation systems traditionally use both.

> **In one line:** Seq2seq models encode an input sequence and decode an output sequence, and attention lets the decoder look at every input position instead of squeezing everything into one vector.

## 39.7 Attention, intuitively and mathematically

### The intuition: every token asks a question

In a transformer, attention is used inside one sequence: every token looks at the other tokens of the same text to work out what it means here. This is **self-attention**. Take the SMS "Never send your PIN, the bank will not ask for it". To understand "it", the model must find "PIN". Self-attention gives each token three learned vectors:

- a **query** (Q): what this token is looking for ("I am a pronoun; which noun do I refer to?")
- a **key** (K): what this token offers to others ("I am a noun, a secret number")
- a **value** (V): the information this token passes on if someone attends to it

Each token compares its query with every key. A high match means "pay attention to that token". The token's new vector is a weighted average of all the values, using those match scores as weights.

> **Analogy:** Self-attention is a library search. Your **query** is what you type in the search box. Every book has a **key**, its catalogue card. You compare your query with every card, and the best matches get most of your attention. What you finally read is the **value**, the books' contents, mixed according to how well each card matched. Every token runs its own search at the same time.

```text
 Token "it" runs its search over the sentence

 query("it") · key(token)  →  score  →  softmax weight
 ─────────────────────────────────────────────────────
 Never                         0.3          0.02
 send                          0.9          0.04
 your                          0.4          0.02
 PIN                           4.1          0.81   ◄── most attention
 bank                          2.2          0.11
 ...                           ...          ...

 new vector for "it" = 0.81·value(PIN) + 0.11·value(bank) + ...
```

### The maths: scaled dot-product attention

Put all the queries of a sequence in a matrix `Q` (one row per token), all keys in `K` and all values in `V`. Then attention is one line:

```text
 Attention(Q, K, V) = softmax( Q · Kᵀ / √d_k ) · V

 Q, K, V : (seq_len, d_k)   one row per token
 Q · Kᵀ  : (seq_len, seq_len)  every query against every key
 softmax : per row, so each token's weights add up to 1
 · V     : (seq_len, d_k)   weighted average of the values
```

Each part has a reason:

- **`Q · Kᵀ`** is a matrix of dot products (Chapter 36). A dot product is large when two vectors point the same way, so it is a natural "how well does this match?" score.
- **`/ √d_k`** keeps the scores at a sensible size. The dot product of two random vectors with `d_k` dimensions grows with `d_k`; for large `d_k` the scores get so big that softmax puts almost all weight on one token and its gradients become tiny. Dividing by the square root of `d_k` keeps their spread roughly constant.
- **softmax** turns each row of scores into weights between 0 and 1 that add up to 1.
- **`· V`** mixes the value vectors with those weights.

`Q`, `K` and `V` come from the same input `X` (the token vectors) through three learned matrices: `Q = X·W_q`, `K = X·W_k`, `V = X·W_v`. Training adjusts these matrices so that the right tokens attend to each other.

### The causal mask

A model that generates text must not peek at future tokens during training, or it could simply copy the next word. A **causal mask** sets every score above the diagonal to minus infinity before softmax, so those weights become zero: token 3 may attend to tokens 1, 2 and 3, but not 4.

```text
 Causal mask for 4 tokens (✓ allowed, · blocked)

             key: send  your  PIN   now
 query send:      ✓     ·     ·     ·
 query your:      ✓     ✓     ·     ·
 query PIN:       ✓     ✓     ✓     ·
 query now:       ✓     ✓     ✓     ✓
```

### Attention in NumPy

```python
import numpy as np

rng = np.random.default_rng(0)


def softmax(x: np.ndarray, axis: int = -1) -> np.ndarray:
    x = x - x.max(axis=axis, keepdims=True)      # subtract the max for stability
    e = np.exp(x)
    return e / e.sum(axis=axis, keepdims=True)


def attention(Q, K, V, mask=None):
    """Scaled dot-product attention. Q, K, V: (seq_len, d_k)."""
    d_k = Q.shape[-1]
    scores = Q @ K.T / np.sqrt(d_k)              # (seq, seq): every query vs every key
    if mask is not None:
        scores = np.where(mask, scores, -1e9)    # hide future positions
    weights = softmax(scores, axis=-1)           # each row sums to 1
    return weights @ V, weights                  # weighted average of the values


tokens = ["send", "your", "PIN", "now"]
seq_len, d_model = len(tokens), 8
X = rng.normal(size=(seq_len, d_model))          # stand-in for token embeddings

W_q = rng.normal(size=(d_model, d_model))        # projections: random here, trained
W_k = rng.normal(size=(d_model, d_model))        # in a real model
W_v = rng.normal(size=(d_model, d_model))

Q, K, V = X @ W_q, X @ W_k, X @ W_v
causal = np.tril(np.ones((seq_len, seq_len), dtype=bool))   # lower triangle = allowed

out, w = attention(Q, K, V, mask=causal)
print(out.shape)                                 # (4, 8): one new vector per token
print(np.round(w, 2))                            # row i: how much token i looks at j
```

```text
(4, 8)
[[1.   0.   0.   0.  ]
 [1.   0.   0.   0.  ]
 [0.17 0.36 0.47 0.  ]
 [0.05 0.35 0.04 0.56]]
```

Read the weight matrix row by row. The first token can only see itself, so its weight is 1. Everything above the diagonal is 0 because of the mask. Every row adds up to 1. With random weights the pattern is meaningless; after training, rows like "it" concentrate on "PIN".

### The cost of attention

The score matrix has `seq_len × seq_len` entries. Doubling the input length quadruples the work and the memory for those scores. This **quadratic cost** is why context windows have limits and why long inputs are slow. Optimised kernels such as **FlashAttention** compute the same result without ever storing the full matrix in GPU memory, which made long contexts much more practical, but the amount of computation still grows with the square of the length.

> **Difference:** **self-attention vs cross-attention.** In self-attention, `Q`, `K` and `V` all come from the same sequence, so tokens look at each other. In cross-attention, the queries come from one sequence (the decoder's output so far) and the keys and values from another (the encoder's output, or an image). Translation models use cross-attention to look at the source sentence; many multimodal models use it to look at image features.

> **Common mistake:** Forgetting the causal mask when you write your own decoder. Training loss then falls almost to zero very quickly, because each position can see the answer, and the model generates garbage at inference time when the future is no longer there. If a language model's loss looks too good to be true, check the mask first.

> **In one line:** Attention lets every token build its new vector as a weighted average of all other tokens' values, with weights from softmax of scaled query-key dot products.

## 39.8 Multi-head attention

One attention pattern per token is limiting. When reading "Send your PIN to 0300-1234567 before 5 pm", one relationship is grammatical (who sends what), another is about the number, another about the time. **Multi-head attention** runs several attention operations in parallel, each with its own smaller `W_q`, `W_k` and `W_v`, so each **head** can learn a different kind of relationship. The heads' outputs are joined (concatenated) and mixed by one more matrix, `W_o`.

```text
 MULTI-HEAD ATTENTION (d_model = 512, 8 heads of 64 dims each)

                    X  (seq, 512)
        ┌───────────┬─────┴─────┬───────────┐
        ▼           ▼           ▼           ▼
    ┌───────┐   ┌───────┐   ┌───────┐   ┌───────┐
    │head 1 │   │head 2 │   │  ...  │   │head 8 │   each: Q,K,V of 64 dims
    │ attn  │   │ attn  │   │       │   │ attn  │   and its own weights
    └───┬───┘   └───┬───┘   └───┬───┘   └───┬───┘
        └───────────┴─────┬─────┴───────────┘
                          ▼
                 concatenate (seq, 512)
                          ▼
                    · W_o (512×512)
                          ▼
                   output (seq, 512)
```

Splitting 512 dimensions into 8 heads of 64 costs about the same as one big head, because each head works in a smaller space. In practice, one big matrix multiplication produces `Q`, `K` and `V` for all heads at once, and a reshape splits them.

### Multi-head attention in NumPy

```python
import numpy as np

rng = np.random.default_rng(0)


def softmax(x, axis=-1):
    x = x - x.max(axis=axis, keepdims=True)
    e = np.exp(x)
    return e / e.sum(axis=axis, keepdims=True)


def multi_head_attention(X, W_q, W_k, W_v, W_o, n_heads, causal=True):
    seq_len, d_model = X.shape
    d_head = d_model // n_heads

    def split(M):                       # (seq, d_model) -> (heads, seq, d_head)
        return M.reshape(seq_len, n_heads, d_head).transpose(1, 0, 2)

    Q, K, V = split(X @ W_q), split(X @ W_k), split(X @ W_v)
    scores = Q @ K.transpose(0, 2, 1) / np.sqrt(d_head)     # (heads, seq, seq)
    if causal:
        mask = np.tril(np.ones((seq_len, seq_len), dtype=bool))
        scores = np.where(mask, scores, -1e9)
    weights = softmax(scores)                                # per head, per row
    heads = weights @ V                                      # (heads, seq, d_head)
    concat = heads.transpose(1, 0, 2).reshape(seq_len, d_model)
    return concat @ W_o, weights                             # mix the heads


seq_len, d_model, n_heads = 4, 8, 2
X = rng.normal(size=(seq_len, d_model))
W_q, W_k, W_v, W_o = (rng.normal(size=(d_model, d_model)) * 0.3 for _ in range(4))

out, weights = multi_head_attention(X, W_q, W_k, W_v, W_o, n_heads)
print(out.shape)        # (4, 8)
print(weights.shape)    # (2, 4, 4): one attention pattern per head
```

### Multi-head attention in PyTorch

In PyTorch you write the same thing with a batch dimension, and use `F.scaled_dot_product_attention`, which picks a fast kernel (such as FlashAttention) when the hardware supports it. Save this file as `mha_torch.py`; the next section imports from it.

```python
import torch
import torch.nn as nn
import torch.nn.functional as F

torch.manual_seed(0)


class MultiHeadSelfAttention(nn.Module):
    def __init__(self, d_model: int, n_heads: int, dropout: float = 0.0):
        super().__init__()
        assert d_model % n_heads == 0, "d_model must divide evenly into heads"
        self.n_heads = n_heads
        self.qkv = nn.Linear(d_model, 3 * d_model)    # Q, K and V in one matmul
        self.out = nn.Linear(d_model, d_model)        # W_o: mixes the heads
        self.dropout = dropout

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        B, T, C = x.shape                             # batch, tokens, channels
        q, k, v = self.qkv(x).split(C, dim=-1)
        # (B, T, C) -> (B, heads, T, d_head)
        q, k, v = (t.view(B, T, self.n_heads, C // self.n_heads).transpose(1, 2)
                   for t in (q, k, v))
        y = F.scaled_dot_product_attention(
            q, k, v,
            is_causal=True,                           # each token sees only the past
            dropout_p=self.dropout if self.training else 0.0,
        )
        y = y.transpose(1, 2).contiguous().view(B, T, C)   # join the heads again
        return self.out(y)


if __name__ == "__main__":
    x = torch.randn(2, 5, 32)                 # batch of 2 sequences, 5 tokens, 32 dims
    attn = MultiHeadSelfAttention(d_model=32, n_heads=4)
    print(attn(x).shape)                      # torch.Size([2, 5, 32])

    # PyTorch also ships a ready-made layer
    mha = nn.MultiheadAttention(embed_dim=32, num_heads=4, batch_first=True)
    mask = nn.Transformer.generate_square_subsequent_mask(5)   # -inf above the diagonal
    y, w = mha(x, x, x, attn_mask=mask)
    print(y.shape, w.shape)                   # (2, 5, 32) (2, 5, 5), averaged over heads
```

```text
torch.Size([2, 5, 32])
torch.Size([2, 5, 32]) torch.Size([2, 5, 5])
```

> **Note:** Many current LLMs use **grouped-query attention** (GQA): several query heads share one key head and one value head. The quality stays close to full multi-head attention, but the stored keys and values (the KV cache, section 39.13) become several times smaller, which makes long contexts and many parallel users cheaper.

> **Difference:** **`F.scaled_dot_product_attention` vs `nn.MultiheadAttention`.** The function only computes `softmax(QKᵀ/√d)·V` on tensors you have already projected and split into heads, and it chooses an efficient kernel for you. The module is a complete layer that owns the `Q`, `K`, `V` and output projections, splits heads and applies masks. Use the module for quick experiments, and the function inside your own layers when you want full control, as most modern model code does.

> **In one line:** Multi-head attention runs several smaller attention operations in parallel so that each head can track a different relationship, then mixes their outputs.

## 39.9 The transformer architecture

Attention is the heart of a transformer, but a full model needs a few more parts. This section adds them one at a time and then shows the whole picture.

> **The problem it solved:** By 2017 the best translation systems were LSTM encoder-decoders with attention. They worked well but processed tokens one after another, so training could not use a GPU's parallelism fully, and information still faded across long distances. The 2017 Google paper "Attention Is All You Need" (Vaswani and colleagues, introduced in Chapter 36) removed recurrence completely and built the encoder and decoder from attention and simple feed-forward layers. All tokens of a training sentence could be processed at once, so models could be trained on far more data in the same time. That property, more than translation quality, is what made today's LLMs possible.

### Positional encoding: where is each token?

Attention by itself ignores order. If you shuffle the tokens, every token gets the same weighted average, just in a different row. "Bank sends PIN" and "PIN sends bank" would look identical. The model needs to know each token's position.

The original transformer added a fixed **sinusoidal positional encoding** to each token embedding: a vector of sine and cosine waves of different frequencies, unique for each position.

```python
import numpy as np


def sinusoidal_positions(max_len: int, d_model: int) -> np.ndarray:
    """The fixed positional encoding from the original transformer paper."""
    pos = np.arange(max_len)[:, None]                    # (max_len, 1)
    i = np.arange(0, d_model, 2)[None, :]                # even dimensions
    angle = pos / (10000 ** (i / d_model))               # lower dims change faster
    pe = np.zeros((max_len, d_model))
    pe[:, 0::2] = np.sin(angle)
    pe[:, 1::2] = np.cos(angle)
    return pe


pe = sinusoidal_positions(max_len=50, d_model=8)
print(pe.shape)                 # (50, 8)
print(np.round(pe[:3], 2))      # positions 0, 1, 2
```

```text
(50, 8)
[[ 0.    1.    0.    1.    0.    1.    0.    1.  ]
 [ 0.84  0.54  0.1   1.    0.01  1.    0.    1.  ]
 [ 0.91 -0.42  0.2   0.98  0.02  1.    0.    1.  ]]
```

| Method | How it works | Where you see it |
|---|---|---|
| Sinusoidal | Fixed sine/cosine waves added to the embeddings | Original transformer |
| Learned absolute | An `nn.Embedding` with one vector per position | BERT, GPT-2 |
| RoPE (rotary) | Rotates `Q` and `K` by an angle that depends on position, so their dot product depends on the distance between tokens | Llama, Qwen, Mistral and many other current LLMs |
| ALiBi | Subtracts a penalty from attention scores that grows with distance | Some models built for long inputs |

**RoPE** (rotary position embedding) is the common choice today. Because it encodes **relative** distance inside the attention scores, models can be adapted to longer contexts than they were first trained on, using techniques that rescale the rotation angles.

### The feed-forward network

After attention mixes information **between** tokens, each token passes **on its own** through a small two-layer network: expand to about four times the width, apply GELU (or a gated variant such as SwiGLU), and project back. This **feed-forward network** (FFN) is applied to each position separately with the same weights. Attention decides what to gather; the FFN processes what was gathered. In large models, most of the parameters live in these FFN layers, and research suggests that much of the model's stored factual knowledge does too.

### Residual connections and layer norm

Each sub-layer (attention or FFN) is wrapped in a **residual connection** (Chapter 38): its output is **added** to its input, `x = x + sublayer(x)`. This gives gradients a direct path through dozens of layers. **Layer normalisation** keeps the numbers in each token's vector at a stable scale. The original transformer normalised **after** each addition (post-norm). Almost every modern LLM normalises **before** each sub-layer (pre-norm), which trains more stably in very deep stacks, and many use the simpler **RMSNorm** instead of LayerNorm.

```text
 ONE DECODER BLOCK (pre-norm, GPT style)

        x  (B, T, d_model)
        │
        ├──────────────────┐
        ▼                  │ residual
   LayerNorm               │
        ▼                  │
   masked multi-head       │
   self-attention          │
        ▼                  │
        + ◄────────────────┘
        │
        ├──────────────────┐
        ▼                  │ residual
   LayerNorm               │
        ▼                  │
   feed-forward network    │
   (d → 4d → GELU → d)     │
        ▼                  │
        + ◄────────────────┘
        │
        ▼
   x' (same shape as x)
```

Because a block's output has the same shape as its input, you can stack as many blocks as you like. Small models stack a dozen; large ones stack many dozens.

### The whole model: a decoder-only transformer

```text
 DECODER-ONLY TRANSFORMER (GPT, Llama, Qwen, Mistral...)

 "Never send your"
        │ tokenizer
        ▼
 [ 9258, 4952, 634 ]                        token IDs   (B, T)
        │ token embedding (+ positions)
        ▼
 ┌─────────────────────────────────┐
 │  decoder block 1                │
 │  (masked attention + FFN)       │
 ├─────────────────────────────────┤
 │  decoder block 2                │        (B, T, d_model)
 ├─────────────────────────────────┤
 │  ...                            │
 ├─────────────────────────────────┤
 │  decoder block N                │
 └─────────────────────────────────┘
        │ final norm
        ▼
 linear "LM head" to vocabulary size        logits  (B, T, vocab)
        │ softmax on the LAST position
        ▼
 P(next token): " PIN" 0.62, " password" 0.11, " OTP" 0.08, ...
```

The token IDs in this diagram are placeholders. The output at **every** position is a prediction of the token that comes next. During training all of them are used, which gives many training examples per sequence. During generation only the last position matters.

### Encoder-only, decoder-only and encoder-decoder

```text
 ENCODER-ONLY            DECODER-ONLY             ENCODER-DECODER
 (BERT)                  (GPT, Llama)             (original transformer, T5)

 sees all tokens         sees only the past       encoder sees all input;
 in both directions      (causal mask)            decoder sees its past
                                                  + encoder via
 ┌──────────┐            ┌──────────┐             cross-attention
 │ encoder  │×N          │ decoder  │×N           ┌────────┐   ┌────────┐
 │ blocks   │            │ blocks   │             │encoder │──►│decoder │
 └────┬─────┘            └────┬─────┘             │ ×N     │   │ ×N     │
      ▼                       ▼                   └────────┘   └───┬────┘
 a vector per token      next-token logits                         ▼
 → classify, tag,        → generate text                  output tokens
   embed for search
```

| Type | Attention | Trained to | Best at | Examples |
|---|---|---|---|---|
| Encoder-only | Bidirectional | Fill in masked words | Classification, tagging, embeddings for search | BERT, RoBERTa, DistilBERT, XLM-R |
| Decoder-only | Causal (past only) | Predict the next token | Generation, chat, general-purpose LLMs | GPT, Llama, Qwen, Mistral, Gemma |
| Encoder-decoder | Encoder bidirectional, decoder causal + cross-attention | Turn input text into output text | Translation, summarisation | Original transformer, T5, BART, Whisper (speech) |

> **Difference:** **encoder-only vs decoder-only models.** An encoder-only model such as BERT reads the whole text at once in both directions, so every token's vector uses its full context. That makes it excellent and cheap for understanding tasks (is this SMS a scam? which words are phone numbers?), but it cannot generate text fluently. A decoder-only model such as GPT reads left to right and is trained to continue text, so it can write explanations, answer questions and follow instructions; with enough scale it also classifies well, but each call costs far more. Most LLMs today are decoder-only because one model can do every task.

> **Common mistake:** Using a huge decoder LLM for a narrow task where a small encoder model would do. A fine-tuned DistilBERT-sized classifier can label thousands of messages per second on a CPU. Calling an LLM API for the same job is slower, costs money per message and adds a network dependency. Use the LLM where you need generation or reasoning, such as ScamShield's explanation, and a small encoder (or the Chapter 37 baseline) as the fast filter.

> **Looking ahead:** Attention's quadratic cost has started a search for alternatives. **State space models** such as the Mamba family and other recurrent-style designs keep a fixed-size memory, and several labs have released **hybrid** models that mix a few attention layers with these cheaper layers. Expect long-context models to use more of these hybrids and more tricks such as sliding-window attention, while the basic transformer block stays the default for years because tooling, hardware kernels and training recipes are built around it. What to learn now: the transformer block in this section, deeply, since every newer design is described as a change to it.

> **In one line:** A transformer stacks identical blocks of attention and feed-forward layers, each wrapped in residual connections and layer norm, on top of token and position embeddings.

## 39.10 Building a mini GPT in PyTorch

Now put the pieces together. The program below builds a tiny decoder-only transformer, trains it on a repeated sentence with a character-level tokenizer and generates text. It runs on a laptop CPU in seconds. Put it next to `mha_torch.py` from section 39.8.

```text
mini-gpt/
├── mha_torch.py      # MultiHeadSelfAttention (section 39.8)
└── minigpt.py        # DecoderBlock, TinyGPT, training and generation
```

```python
"""minigpt.py: a tiny GPT-style decoder, trained and sampled on a laptop."""
import torch
import torch.nn as nn
import torch.nn.functional as F

from mha_torch import MultiHeadSelfAttention   # the class from section 39.8


class DecoderBlock(nn.Module):
    """One pre-norm transformer decoder block, GPT style."""

    def __init__(self, d_model: int, n_heads: int, dropout: float = 0.1):
        super().__init__()
        self.ln1 = nn.LayerNorm(d_model)
        self.attn = MultiHeadSelfAttention(d_model, n_heads, dropout)
        self.ln2 = nn.LayerNorm(d_model)
        self.ffn = nn.Sequential(                 # position-wise feed-forward network
            nn.Linear(d_model, 4 * d_model),
            nn.GELU(),
            nn.Linear(4 * d_model, d_model),
            nn.Dropout(dropout),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = x + self.attn(self.ln1(x))            # residual around attention
        x = x + self.ffn(self.ln2(x))             # residual around the FFN
        return x


class TinyGPT(nn.Module):
    def __init__(self, vocab_size: int, d_model=64, n_heads=4, n_layers=2, max_len=128):
        super().__init__()
        self.tok_emb = nn.Embedding(vocab_size, d_model)   # token id -> vector
        self.pos_emb = nn.Embedding(max_len, d_model)      # position -> vector
        self.blocks = nn.ModuleList(DecoderBlock(d_model, n_heads) for _ in range(n_layers))
        self.ln_f = nn.LayerNorm(d_model)
        self.head = nn.Linear(d_model, vocab_size, bias=False)  # vector -> logits
        self.head.weight = self.tok_emb.weight             # weight tying (GPT-2 does this)
        nn.init.normal_(self.tok_emb.weight, std=0.02)     # small start: loss near ln(vocab)
        nn.init.normal_(self.pos_emb.weight, std=0.02)

    def forward(self, ids: torch.Tensor) -> torch.Tensor:
        B, T = ids.shape
        pos = torch.arange(T, device=ids.device)
        x = self.tok_emb(ids) + self.pos_emb(pos)          # (B, T, d_model)
        for block in self.blocks:
            x = block(x)
        return self.head(self.ln_f(x))                     # (B, T, vocab_size)


if __name__ == "__main__":
    torch.manual_seed(0)
    text = "send your pin now. never send your pin. " * 50
    chars = sorted(set(text))
    stoi = {c: i for i, c in enumerate(chars)}            # character-level tokenizer
    data = torch.tensor([stoi[c] for c in text])

    model = TinyGPT(vocab_size=len(chars))
    opt = torch.optim.AdamW(model.parameters(), lr=3e-3)
    block = 32                                            # context length in training

    for step in range(300):
        starts = torch.randint(0, len(data) - block - 1, (16,))
        x = torch.stack([data[s:s + block] for s in starts])          # inputs
        y = torch.stack([data[s + 1:s + block + 1] for s in starts])  # shifted by one
        logits = model(x)
        loss = F.cross_entropy(logits.view(-1, logits.size(-1)), y.view(-1))
        opt.zero_grad()
        loss.backward()
        opt.step()
        if step % 100 == 0:
            print(step, round(loss.item(), 3))

    print(sum(p.numel() for p in model.parameters()), "parameters")

    model.eval()
    ids = torch.tensor([[stoi[c] for c in "never "]])
    with torch.no_grad():
        for _ in range(30):
            logits = model(ids[:, -block:])[:, -1, :]        # logits for the next token
            next_id = torch.argmax(logits, dim=-1, keepdim=True)
            ids = torch.cat([ids, next_id], dim=1)
    print("".join(chars[i] for i in ids[0].tolist()))
```

```bash
python minigpt.py
```

```text
0 2.65
100 0.114
200 0.049
109184 parameters
never send your pin. send your pin n
```

Your loss values may differ slightly with another PyTorch version or machine. Look at what each part does:

- **The training pairs.** `y` is `x` shifted by one character. At every position the model learns to predict the next character, so one 32-character window gives 32 training examples. This is exactly how LLMs are pre-trained, with subword tokens instead of characters.
- **The starting loss.** About 2.65, close to `ln(vocab_size)`, which is what a model that guesses uniformly would score (the check from Chapter 38). The small initialisation makes this true.
- **Weight tying.** The output layer reuses the embedding matrix, which saves parameters and often helps. GPT-2 did this.
- **The generation loop.** Feed the text in, take the logits at the last position, pick a token, append it and repeat. This loop is all that "generating" means.

The model has about 109,000 parameters and has memorised one sentence. A real LLM uses the same structure with a subword tokenizer, a much larger `d_model`, many more layers and heads, and trillions of training tokens.

> **Tip:** For a fuller version of this exercise, read Andrej Karpathy's open-source **nanoGPT** repository and his video "Let's build GPT: from scratch, in code, spelled out". They extend exactly this design to a model that trains on real text.

> **In one line:** A GPT is token and position embeddings, a stack of masked attention plus feed-forward blocks, and a linear layer to vocabulary logits, trained to predict each next token.

## 39.11 BERT vs GPT families

> **The problem it solved:** Before 2018, most NLP models were trained from scratch for each task, with only pre-trained word vectors as a head start, so every new task needed a large labelled dataset. In June 2018 OpenAI's **GPT** (Alec Radford and colleagues) showed that a transformer decoder pre-trained on unlabelled books and then fine-tuned on each task beat many task-specific models. In October 2018 Google's **BERT** (Jacob Devlin and colleagues) pre-trained a transformer **encoder** by hiding random words and asking it to fill them in, using context from both sides, and it set new records across many language understanding benchmarks. Together they established the pattern you still use: **pre-train once on huge unlabelled text, then adapt to the task**.

### How each family is pre-trained

```text
 BERT: masked language modelling (fill in the blanks)
   input:   "never [MASK] your PIN to [MASK]"
   predict:          send              anyone
   uses words on BOTH sides of each blank

 GPT: causal language modelling (predict the next token)
   input:   "never send your PIN to"
   predict: "send your PIN to anyone"   (each position predicts the next)
   uses only the words to the LEFT
```

BERT was released in two sizes, BERT-base (about 110 million parameters) and BERT-large (about 340 million). GPT-2 (2019) had up to 1.5 billion parameters, and GPT-3 (2020) had 175 billion. Today's large models are bigger still, though most closed providers no longer publish their sizes.

| | BERT family | GPT family |
|---|---|---|
| Architecture | Encoder-only | Decoder-only |
| Reads text | Both directions at once | Left to right |
| Pre-training task | Masked language modelling | Next-token prediction |
| Output | A contextual vector per token | A probability for the next token |
| Typical use | Classification, NER, embeddings, re-ranking (Chapter 41) | Chat, writing, code, reasoning, agents |
| Typical size | Millions to hundreds of millions of parameters | Billions and up |
| Cost per request | Very low, runs on a CPU | Higher, usually a GPU or an API |

The third family, **encoder-decoder** models such as **T5** (Google, 2019), treats every task as text in, text out ("translate English to Urdu: ...", "summarise: ..."). Whisper, the speech recognition model, uses the same layout with audio going into the encoder.

> **Difference:** **masked language modelling vs causal language modelling.** Masked LM hides some tokens and predicts them from both sides, which produces excellent representations of text but no natural way to generate new text one token after another. Causal LM predicts each token from the ones before it, which is exactly the generation task, and every position of every training text gives a training signal. Causal LM won as the base for general assistants because generation covers every task.

> **Real-world example:** **ScamShield AI** can use both families. A multilingual encoder (for example an XLM-RoBERTa-sized model fine-tuned on your labelled Urdu, Roman Urdu and English messages) gives a fast scam probability for every message, on your own server. Only messages above a threshold go to a GPT-style LLM, which writes the explanation in the user's language. The encoder handles volume cheaply, and the decoder handles language generation. This is the same "small model first, LLM second" design as the end of Chapter 38, with a transformer instead of the bag-of-embeddings network.

> **From the past:** In February 2019 **OpenAI** announced **GPT-2**, a language model that could write long, convincing passages of text, but released only a small version. It said the full model, with 1.5 billion parameters, might be misused to produce fake news, spam or impersonation at scale. Many researchers criticised the decision as overcautious or as publicity, while others welcomed a debate about releasing powerful models. OpenAI released larger versions in stages during 2019 and the full model in November 2019, saying it had not seen strong evidence of misuse so far. The lesson for you: deciding whether and how to release a model, and to whom, became an engineering and policy question at the same time as model quality. When you publish a model or an AI feature, think about misuse as part of the design, the same way you think about security (Chapter 43).

> **In one line:** BERT-style encoders read text in both directions and are best at understanding it cheaply, while GPT-style decoders predict the next token and can generate anything.

## 39.12 How LLMs are trained

A modern assistant model goes through several training stages. Each stage uses a different kind of data and changes the model's behaviour in a different way.

```text
 STAGE 1: PRE-TRAINING
   data:   huge unlabelled text (web pages, books, code)
   task:   predict the next token
   cost:   enormous: weeks on thousands of GPUs
   result: BASE MODEL, continues any text
        │
        ▼
 STAGE 2: SUPERVISED FINE-TUNING (SFT)
   data:   example dialogues (prompt → ideal answer)
   task:   predict the answer tokens only
   result: INSTRUCT MODEL, follows instructions
        │
        ▼
 STAGE 3: PREFERENCE TUNING
   data:   ranked answers or a reward signal
   method: RLHF, RLAIF, DPO, RL on checkable tasks
   result: ASSISTANT MODEL, more helpful, safer, preferred answers
```

### Stage 1: pre-training

Pre-training is the loop from section 39.10 at enormous scale: take text, predict each next token, measure the cross-entropy loss, backpropagate, update. The data is a filtered mix of web pages, books, code, scientific papers and other sources, cleaned of duplicates and low-quality pages, often trillions of tokens in total. The model is never told what is true. It only learns to predict what text tends to come next. To do that well, it has to absorb grammar, facts that appear often, styles, programming languages and some reasoning patterns.

The result is a **base model**. Ask a base model "What is the capital of Pakistan?" and it may answer, or it may continue with three more quiz questions, because that is what often follows such a line on the web.

### Scaling laws

> **The problem it solved:** Training a large model costs a great deal of money, so you want to know in advance how big to make it and how much data to use. In 2020 **Jared Kaplan** and colleagues at OpenAI showed that the loss of language models falls smoothly and predictably, following power laws, as you increase parameters, data and compute. In 2022 **Jordan Hoffmann** and colleagues at DeepMind trained a model called **Chinchilla** and showed that many large models of the time were too big for the amount of data they had seen: for a fixed compute budget, parameters and training tokens should grow together. The rule of thumb people took from it is roughly 20 training tokens per parameter.

Scaling laws have two practical effects. They let labs predict a big model's loss from small experiments, and they explain why today's models are trained on far more tokens than earlier ones. Many recent models are deliberately trained on much more data than the Chinchilla ratio, because a smaller model trained for longer is cheaper to **serve**, and serving costs come from every user request.

### Stage 2: instruction tuning (SFT)

**Supervised fine-tuning** continues training on a much smaller set of high-quality examples: a prompt and the ideal answer, often written or checked by people. The loss is computed only on the answer tokens. The examples are formatted with the model's **chat template**, special tokens that mark where each role's message starts and ends, which is how the model learns the system, user and assistant roles you will use in Chapter 40.

### Stage 3: learning from preferences

It is easier for a person to say which of two answers is better than to write a perfect answer. Preference tuning uses that.

- **RLHF** (reinforcement learning from human feedback): people rank several answers to the same prompt; a separate **reward model** learns to predict those rankings; then the LLM is trained with reinforcement learning (classically an algorithm called PPO) to produce answers the reward model scores highly, with a penalty for drifting too far from the SFT model.
- **RLAIF** (reinforcement learning from AI feedback): another model produces the preference judgements, guided by written principles. Anthropic's **Constitutional AI** work (2022) is a well-known example.
- **DPO** (direct preference optimisation, Rafailov and colleagues, 2023): skips the separate reward model and the RL loop. It trains directly on pairs of "chosen" and "rejected" answers with a simple classification-style loss, which is much easier to run. Chapter 43 shows DPO with the TRL library.

> **The problem it solved:** GPT-3 was capable but not helpful by default: it often ignored instructions, made things up and produced toxic text when prompted badly. In 2022 OpenAI published the **InstructGPT** paper (Long Ouyang and colleagues), which combined supervised fine-tuning and RLHF. Human evaluators preferred the answers of a much smaller InstructGPT model to those of the original 175-billion-parameter GPT-3. ChatGPT, released in November 2022, was trained with the same approach. The lesson the field took was that how a model is post-trained matters as much to users as how big it is.

### Reasoning models

Since 2024, providers have released **reasoning models** that produce a long internal chain of intermediate steps before the final answer. They are trained with reinforcement learning on tasks whose answers can be checked automatically, such as maths problems with known results and code with unit tests. Spending more tokens on "thinking" improves accuracy on hard problems, at the cost of more latency and more billed tokens. In Chapter 40 you will see this as the `reasoning` effort setting.

> **Difference:** **base model vs instruct (chat) model.** A base model has only been pre-trained; it continues text and is the starting point for your own fine-tuning. An instruct model has also had SFT and preference tuning; it answers questions, follows a chat template and refuses some requests. For an application, you almost always want the instruct model. On Hugging Face, look for names ending in `-Instruct` or `-chat`.

> **Difference:** **RLHF vs DPO.** RLHF trains a reward model on human rankings and then optimises the LLM against it with reinforcement learning, which is powerful but complex and unstable to run. DPO uses the same kind of preference pairs but turns them into a direct loss on the LLM, with no separate reward model and no RL loop. DPO is the usual choice for teams fine-tuning open models; large labs use RLHF-style methods and newer RL techniques as well.

> **Common mistake:** Believing that fine-tuning is the way to teach a model new facts, such as Pillpoint's current stock list. Fine-tuning mostly changes **behaviour** (format, tone, style, task focus). Facts that change, or that must be quoted exactly, belong in the prompt through retrieval (Chapter 41). Chapter 43 has the full decision table for prompting vs RAG vs fine-tuning.

> **Looking ahead:** A growing share of training effort is going into the stages after pre-training: reinforcement learning on checkable tasks, synthetic training data generated and filtered by other models, and training for tool use and multi-step agent work (Chapter 42). Expect new models to differ from each other more in post-training than in architecture, and expect more small open models distilled from larger ones. What to learn now: how preference data and evaluation sets are built, because those skills transfer to fine-tuning your own models in Chapter 43.

> **In one line:** An LLM is pre-trained to predict the next token on huge text, then instruction-tuned on example dialogues, then tuned on preferences so its answers are the kind people want.

## 39.13 Inference: how a model generates text

**Inference** means using a trained model. For an LLM, it is the generation loop you wrote in section 39.10: run the tokens through the model, get a probability for every possible next token, pick one, append it, repeat until a stop token or a length limit.

```text
 THE GENERATION LOOP

 prompt tokens ──► model ──► logits (one score per vocab entry)
      ▲                          │
      │                          ▼  temperature, top-k, top-p
      │                      probabilities
      │                          │
      │                          ▼  pick one (greedy or sample)
      └──── append ◄──────── next token ──► stop token? → done
```

### Choosing the next token

The logits are turned into a probability distribution with softmax. The **decoding strategy** decides which token to take from it.

- **Greedy decoding**: always take the most likely token. Deterministic and good for short, factual answers, but long outputs can become repetitive.
- **Temperature**: divide the logits by `T` before softmax (Chapter 36). `T < 1` sharpens the distribution towards the top choices, `T > 1` flattens it towards more surprising ones. `T = 0` is treated as greedy.
- **Top-k**: keep only the `k` most likely tokens, set the rest to zero and sample among those `k`.
- **Top-p (nucleus sampling)**: keep the smallest set of tokens whose probabilities add up to at least `p` (say 0.9), and sample within it. When the model is confident the set is small; when it is unsure the set is larger. This adapts better than a fixed `k`.

```python
import numpy as np

rng = np.random.default_rng(42)
vocab = ["scam", "safe", "fraud", "fake", "real", "banana"]
logits = np.array([3.0, 1.5, 2.5, 2.0, 0.5, -2.0])   # model output for the next token


def softmax(z):
    z = z - z.max()
    e = np.exp(z)
    return e / e.sum()


def sample(logits, temperature=1.0, top_k=None, top_p=None):
    if temperature == 0:                         # greedy: always the top token
        return int(np.argmax(logits))
    z = logits / temperature                     # < 1 sharpens, > 1 flattens
    if top_k is not None:                        # keep only the k best tokens
        kth = np.sort(z)[-top_k]
        z = np.where(z >= kth, z, -np.inf)
    probs = softmax(z)
    if top_p is not None:                        # nucleus: smallest set with mass >= p
        order = np.argsort(probs)[::-1]
        cumulative = np.cumsum(probs[order])
        keep = order[: np.searchsorted(cumulative, top_p) + 1]
        filtered = np.zeros_like(probs)
        filtered[keep] = probs[keep]
        probs = filtered / filtered.sum()
    return int(rng.choice(len(probs), p=probs))


print(" ".join(f"{w}={p:.3f}" for w, p in zip(vocab, softmax(logits))))
runs = {
    "greedy": dict(temperature=0),
    "T=0.5": dict(temperature=0.5),
    "T=1.5": dict(temperature=1.5),
    "top_k=2": dict(top_k=2),
    "top_p=0.8": dict(top_p=0.8),
}
for label, settings in runs.items():
    picks = [vocab[sample(logits, **settings)] for _ in range(10)]
    print(f"{label:<10}", " ".join(picks))
```

```text
scam=0.437 safe=0.098 fraud=0.265 fake=0.161 real=0.036 banana=0.003
greedy     scam scam scam scam scam scam scam scam scam scam
T=0.5      fraud scam fraud fraud scam fake fraud fraud scam scam
T=1.5      safe real fraud fake safe scam fraud scam fake fraud
top_k=2    fraud scam fraud fraud fraud scam scam scam scam fraud
top_p=0.8  fraud fake scam scam scam scam scam scam scam fraud
```

At temperature 1.5, even "safe" and "real" appear. With `top_k=2`, only "scam" and "fraud" can ever be chosen. With `top_p=0.8`, the first three tokens (0.437 + 0.265 + 0.161 ≥ 0.8) are kept and "banana" can never appear.

**Beam search** is a different strategy: keep the `b` most likely partial sequences at each step, extend each, and keep the best `b` again. It finds high-probability sequences and is still used in translation and speech recognition, but for open-ended chat it tends to produce bland, repetitive text, so chat models use sampling.

> **Difference:** **temperature vs top-p.** Temperature reshapes the whole distribution: it changes how much more likely the top token is than the others. Top-p cuts off the unlikely tail and leaves the shape of the rest unchanged. Providers usually advise changing one of them, not both. For ScamShield's verdict, use a low temperature (or the provider's default with structured output); for brainstorming slogans, a higher one.

> **Common mistake:** Expecting `temperature=0` to give exactly the same output every time from an API. It makes decoding greedy, but tiny numerical differences in GPU arithmetic, batching with other users' requests and model updates can still change a token, and one changed token changes everything after it. If your tests need fixed outputs, test the structure and key facts of the answer, or cache results, rather than comparing whole strings.

### The context window

The **context window** is the maximum number of tokens the model can handle in one call, counting your input **and** its output. GPT-3 had a window of 2,048 tokens; many current models accept hundreds of thousands, and some a million or more. Three things to know:

- Everything the model "knows" about your conversation must be inside the window. Anything outside it does not exist for the model.
- A long window is not the same as good use of it. Models often find information at the start and end of a long input more reliably than in the middle, so put the important instructions and data where they are easy to find, and test retrieval from long inputs yourself.
- Cost and latency grow with input length, even when the model accepts it.

### The KV cache

When generating token 501, the model needs the keys and values of tokens 1 to 500 at every layer. Recomputing them for every new token would repeat almost all the work. Instead, the server stores them in a **KV cache** and only computes `Q`, `K` and `V` for the newest token.

The cache costs memory. For each token it stores a key and a value vector for every layer and every key/value head:

```text
 KV cache bytes per token = 2 × layers × kv_heads × head_dim × bytes

 Example (a hypothetical model):
   32 layers, 8 KV heads, head_dim 128, bf16 (2 bytes per number)
   per token     = 2 × 32 × 8 × 128 × 2   = 131,072 bytes   (128 KiB)
   8,192 tokens  ≈ 1 GiB      per conversation
   128,000 tokens ≈ 15.6 GiB  per conversation
```

That is why long contexts are expensive to serve, why grouped-query attention (fewer KV heads) is popular, and why providers offer cheaper **cached input** prices when many requests start with the same prefix (Chapter 40).

> **Difference:** **prefill vs decode.** Prefill is the first phase: the model reads your whole prompt in one parallel pass and fills the KV cache. It decides the **time to first token**, and it is fast per token because it uses the GPU fully. Decode is the second phase: one token per step, each step waiting for the previous one. It decides how long the answer takes to finish, roughly output tokens divided by tokens per second. Long prompts slow the start; long answers slow the end.

> **Real-world example:** In **BloodBridge**, a hospital coordinator might ask an assistant to "summarise all replies to request #4812". With 300 donor replies, the prompt is long, so the first word takes a moment to appear (prefill), and then the summary streams at a steady speed (decode). Streaming the answer to the dashboard (Chapter 40) makes the wait feel much shorter, and keeping the summary short reduces the decode time and the output cost.

> **In one line:** Generation is a loop that turns logits into one chosen token at a time with greedy, temperature, top-k, top-p or beam search, limited by the context window and sped up by the KV cache.

## 39.14 Why LLMs hallucinate

A **hallucination** is output that sounds confident and fluent but is false or unsupported: an invented court case, a medicine dose that does not exist, a bank helpline number that belongs to nobody. It is not a rare bug. It follows directly from how LLMs work.

- **The training goal is plausible text, not true text.** Pre-training rewards the most likely continuation. A plausible-sounding citation scores well even if the paper does not exist.
- **Knowledge is compressed, not stored.** The model does not keep a copy of its training data. Facts seen many times are recalled well; facts seen rarely (a small Pakistani pharmacy chain, a recent law) are reconstructed approximately.
- **The model rarely says "I don't know" unless trained to.** Sampling always produces some token. Guessing often scores better on tests than abstaining, which can reward confident guesses during training.
- **Training data has a cutoff date.** Events after it are unknown, but the model may still answer as if it knew.
- **Sampling can pick a wrong token,** and every later token builds on it.

> **From the past:** In November 2022 **Meta AI** released **Galactica**, a language model trained on scientific papers and other scientific text, with a public demo that invited people to generate literature reviews, wiki-style articles and explanations. Within days, scientists posted examples of fluent, authoritative-sounding text that was wrong, including references to papers that did not exist. Meta removed the public demo after about three days, while leaving the model available to researchers. The lesson for you: in a domain where users trust the format (a scientific article, a medical leaflet, a legal letter), a confident wrong answer does more harm than no answer. For Pillpoint or ScamShield, never let the model state doses, phone numbers or legal facts that are not supplied by your own data.

### What reduces hallucinations

| Technique | How it helps | Chapter |
|---|---|---|
| Retrieval (RAG) | Put the real facts in the prompt and ask the model to answer only from them, with citations | 41 |
| Clear instructions | Tell the model what to do when the answer is not in the context: say so | 40 |
| Structured output | Force fields with fixed choices (verdict: scam / suspicious / safe) instead of free text | 40 |
| Tools | Let the model call your API for live data (stock, donor status) instead of guessing | 42 |
| Lower temperature | Fewer unlikely tokens, especially for factual tasks | 39.13 |
| Checking in code | Validate numbers, URLs, phone numbers and IDs against your database before showing them | 40 |
| Evaluation | Measure the hallucination rate on a test set and track it over time | 43 |

> **Common mistake:** Asking the model to give its sources and trusting them. Without retrieval, a model asked for sources will generate plausible ones, with realistic titles, authors and links. Real citations come from your retrieval system: you supply the documents, the model refers to them by ID, and your code turns IDs into links (Chapter 41).

> **Real-world example:** **Pillpoint**'s search shows which nearby pharmacy has a medicine in stock. If you add an LLM assistant ("Where can I find Augmentin near Gulberg?"), the model must never answer from memory: it has never seen your stock table, and stock changes every hour. The assistant should call your NestJS search endpoint as a tool (Chapter 42) or receive the search results in the prompt, answer only from them, and say "I could not find it in stock nearby" when the results are empty.

> **In one line:** LLMs hallucinate because they are trained to produce plausible text from compressed memory, so facts that matter must come from your data and be checked by your code.

## 39.15 Model families today

Model names and rankings change every few months, so this section describes the families and the choices they represent, not scores. Check each provider's model page and current independent evaluations when you choose.

| Family | Made by | How you get it |
|---|---|---|
| GPT | OpenAI | Closed: API and ChatGPT (OpenAI has also released some open-weight models) |
| Claude | Anthropic | Closed: API and Claude apps |
| Gemini | Google | Closed: API and Gemini apps (Google's open-weight family is Gemma) |
| Llama | Meta | Open weights under Meta's own licence |
| Mistral | Mistral AI (France) | Some open-weight models (several under Apache 2.0), some API-only |
| Qwen | Alibaba | Open weights for many sizes, plus API models |
| DeepSeek | DeepSeek (China) | Open weights for its main models, plus an API |
| Gemma | Google | Open weights, small to medium sizes |

> **Difference:** **closed models vs open-weight models.** A closed model runs only on the provider's servers; you send data to its API, pay per token and get the latest capabilities without managing GPUs, but you cannot inspect, modify or host it. An open-weight model's trained weights can be downloaded, run on your own hardware, fine-tuned and kept private, but you pay for and operate the GPUs yourself. "Open weights" is not always "open source": the training data and code are usually not released, and the licence may restrict use, so read it before shipping a product.

### Multimodal models

A **multimodal** model accepts more than text: images, audio, sometimes video, and some produce images or speech too. The common design for image input is a **vision encoder** (often a vision transformer that cuts the image into small patches and treats each patch like a token) whose output vectors are projected into the LLM's embedding space. The LLM then attends to image "tokens" and text tokens in the same sequence. That is how ScamShield AI can send a WhatsApp screenshot to a model and get an explanation of the scam (Chapter 40). Images cost tokens too, often hundreds per image depending on size and detail settings.

### Mixture of experts

Several large open models use a **mixture of experts** (MoE) design: each FFN layer contains many expert sub-networks, and a small router picks a few of them for each token. The model has a large total parameter count, but each token only uses a fraction of it, so it computes faster than a dense model of the same total size. All experts must still fit in memory, though, so MoE models need a lot of RAM or VRAM to run.

### Small vs large models

| | Small models (roughly 1 to 10 billion parameters) | Large frontier models |
|---|---|---|
| Where they run | Laptop, phone, one GPU, your own server | Provider data centres |
| Cost per request | Very low once you have the hardware | Pay per token |
| Speed | Fast for short outputs | Varies; reasoning modes are slower |
| Privacy | Data can stay on your machine | Data goes to the provider (check its data policy) |
| Strengths | Narrow tasks, classification, extraction, simple chat, after fine-tuning | Hard reasoning, long documents, coding, many languages, tool use |
| Weaknesses | Weaker reasoning and world knowledge, more hallucination, often weaker in Urdu | Cost, latency, dependency on a vendor |

> **Key idea:** Choose the smallest model that passes your evaluation set, not the biggest model you can afford. Start with a strong API model to learn what "good" looks like, build a test set, then try smaller or open models against the same test set.

> **Looking ahead:** Models that are trained from the start on text, images and audio together, rather than a text model with a vision encoder attached, are becoming common, and several providers offer real-time speech-to-speech models. At the same time, small open models keep getting better for their size, and phone and laptop chips now include neural processing units built for them. Expect more features to run partly on-device, with a cloud model as the fallback for hard cases. What to learn now: how to evaluate a small local model against an API model on your own task, and how to route between them.

> **In one line:** Closed models (GPT, Claude, Gemini) are rented through APIs, open-weight models (Llama, Mistral, Qwen, DeepSeek, Gemma) can be run yourself, and the right choice is the smallest one that passes your tests.

## 39.16 Hugging Face: the Hub, transformers and datasets

**Hugging Face** is the main place where open models and datasets are shared, and the company behind the libraries most people use to run them.

| Part | What it is |
|---|---|
| **Hub** (huggingface.co) | Git-based hosting for models, datasets and demo apps (**Spaces**). Each model has a **model card**: what it is, how it was trained, its licence and limits |
| **`transformers`** | Python library that loads thousands of model architectures with one API and runs or fine-tunes them on PyTorch |
| **`tokenizers`** | Fast Rust-based tokenizers, used by `transformers` under the hood |
| **`datasets`** | Loads, streams and processes datasets from the Hub or your own files |
| **`peft`, `trl`, `accelerate`** | Efficient fine-tuning (LoRA), preference training (DPO) and multi-GPU training, used in Chapter 43 |

> **The problem it solved:** In 2018, every research lab released its pre-trained models in its own format with its own loading code, often for one framework only. Trying BERT, then GPT-2, then another model meant learning three codebases. Hugging Face's `transformers` library, which began as a PyTorch port of Google's BERT code, put many models behind the same few classes (`AutoTokenizer`, `AutoModel`, `pipeline`) and a shared hub. Loading a different model became a one-line change of the model name.

```bash
pip install "transformers[torch]" datasets
```

### Pipelines: one line per task

A **pipeline** bundles the tokenizer, the model and the pre- and post-processing for a task. The first run downloads the model to a local cache (`~/.cache/huggingface`).

```python
from transformers import pipeline

classify = pipeline(                   # encoder fine-tuned for sentiment (English only)
    "sentiment-analysis",
    model="distilbert/distilbert-base-uncased-finetuned-sst-2-english",
)
print(classify("The pharmacy had my medicine in stock. Great service!"))   # POSITIVE

fill = pipeline("fill-mask", model="google-bert/bert-base-uncased")   # masked LM
for guess in fill("Never share your [MASK] with anyone.")[:3]:
    print(guess["token_str"], round(guess["score"], 3))

zero_shot = pipeline(                  # labels chosen at run time, no training
    "zero-shot-classification", model="facebook/bart-large-mnli")
print(zero_shot(
    "Congratulations! You won a prize. Send your CNIC number to claim it.",
    candidate_labels=["scam", "personal message", "bank notification"],
))
```

The exact scores depend on the model version. Always pin the model name, not only the task: a pipeline created with only a task name uses a default model that can change between library versions.

### Text generation with `AutoTokenizer` and `AutoModelForCausalLM`

Pipelines hide the details. For a chat model you often want control over the chat template and the generation settings. This example uses a small instruct model so that it runs on a CPU; any causal LM on the Hub works the same way.

```python
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

model_id = "Qwen/Qwen2.5-0.5B-Instruct"         # small open instruct model
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForCausalLM.from_pretrained(model_id, dtype="auto")   # bf16 if available
model.eval()

messages = [
    {"role": "system", "content": "You explain scam messages in one short paragraph."},
    {"role": "user",
     "content": "Is this a scam? 'Your account is blocked. Send PIN to 0300-1234567.'"},
]

inputs = tokenizer.apply_chat_template(         # adds the model's special role tokens
    messages,
    add_generation_prompt=True,                 # end with the assistant's turn marker
    return_tensors="pt",
    return_dict=True,                           # input_ids and attention_mask
).to(model.device)

with torch.inference_mode():
    output = model.generate(
        **inputs,
        max_new_tokens=120,                     # limit the answer length
        do_sample=True,                         # sample instead of greedy
        temperature=0.3,
        top_p=0.9,
    )

new_tokens = output[0][inputs["input_ids"].shape[1]:]       # drop the prompt tokens
print(tokenizer.decode(new_tokens, skip_special_tokens=True))
print(len(inputs["input_ids"][0]), "prompt tokens,", len(new_tokens), "new tokens")
```

What each step does:

- `AutoTokenizer` and `AutoModelForCausalLM` read the model's config from the Hub and pick the right classes for its architecture.
- `apply_chat_template` turns the messages into the exact token format the model was trained with. Print `tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)` once to see the special tokens.
- `generate` runs the generation loop from section 39.13 with a KV cache. Use `do_sample=False` for greedy decoding, or `num_beams=4` for beam search.
- The output contains the prompt followed by the new tokens, so slice off the prompt before decoding.

> **Note:** Older `transformers` versions used the argument name `torch_dtype` instead of `dtype`. If you get an error about `dtype`, upgrade the library or use the older name. On a machine with a GPU, add `device_map="auto"` (it needs the `accelerate` package) to place the model on the GPU automatically.

### Datasets

```python
from datasets import load_dataset
from transformers import AutoTokenizer

ds = load_dataset("stanfordnlp/imdb")           # film reviews labelled positive/negative
print(ds)                                       # train / test / unsupervised splits
print(ds["train"][0]["text"][:200], ds["train"][0]["label"])

tok = AutoTokenizer.from_pretrained("distilbert/distilbert-base-uncased")
tokenised = ds["train"].map(           # tokenise in batches; results are cached on disk
    lambda b: tok(b["text"], truncation=True), batched=True)
print(tokenised.column_names)                   # adds input_ids and attention_mask
```

The same `load_dataset` call reads your own data with `load_dataset("csv", data_files="scam_messages.csv")`, which is how you would prepare ScamShield training data for fine-tuning in Chapter 43.

> **Warning:** A model on the Hub is code and data from a stranger. Prefer models in the **safetensors** format, which stores only numbers, over old pickle-based `.bin` files, which can run code when loaded. Do not pass `trust_remote_code=True` unless you have read the code and trust the publisher. Chapter 37 described malicious models found on the Hub in 2024. Also read the licence on the model card before using a model in a paid product.

> **Difference:** **`pipeline` vs `AutoModel...` classes.** A pipeline is a convenience wrapper: one call does tokenisation, the forward pass and decoding for a named task, which is perfect for trying a model. The `AutoTokenizer` and `AutoModel...` classes give you the raw tokenizer and model, so you control the chat template, batching, generation settings and devices. Start with a pipeline, move to the classes when you need control or performance.

> **In one line:** Hugging Face hosts open models and datasets, and its `transformers` library loads any of them with the same few classes, from one-line pipelines to full control over generation.

## 39.17 Running models locally: Ollama, llama.cpp and quantisation

Running an LLM on your own machine is useful for privacy, offline work, experiments without API bills, and testing your app against an open model. The main obstacle is memory.

### Memory and quantisation

Each parameter is a number. In 16-bit format (bf16 or fp16) it takes 2 bytes, so the weights alone need:

```text
 memory for weights ≈ parameters × bytes per parameter

 7 billion parameters:
   16-bit  (2 bytes)     ≈ 14 GB
   8-bit   (1 byte)      ≈  7 GB
   4-bit   (0.5 bytes)   ≈  3.5 GB
 plus extra for the KV cache (section 39.13) and the runtime
```

**Quantisation** stores weights with fewer bits, for example 4-bit integers plus a scale factor for each small group of weights. Quality drops a little, often only slightly at 8-bit and somewhat more at 4-bit and below, while memory and speed improve a lot. This is what lets a 7-billion-parameter model run on a laptop with 16 GB of RAM.

> **The problem it solved:** When Meta released its first LLaMA models to researchers in early 2023, running them normally needed data-centre GPUs. In March 2023 **Georgi Gerganov** released **llama.cpp**, a plain C/C++ implementation that ran LLaMA on an ordinary MacBook's CPU using 4-bit quantised weights. It showed that useful LLMs could run on consumer hardware, and a large community grew around it. In August 2023 the project introduced **GGUF**, a single-file format that holds the quantised weights, the tokenizer and the model's settings together. Ollama, LM Studio and many other tools build on llama.cpp and GGUF.

GGUF files carry names like `Q4_K_M` or `Q8_0`: the number is roughly the bits per weight, and the letters name the quantisation scheme. `Q4_K_M` is a common balance of size and quality.

| Tool | What it is | Best for |
|---|---|---|
| **Ollama** | A local server and CLI that downloads and runs models, built on llama.cpp | The easiest way to run models locally and call them from code |
| **llama.cpp** | The C/C++ inference engine itself, with `llama-cli` and `llama-server` | Full control, any GGUF file, embedded use |
| **LM Studio** | A desktop app with a model browser and chat window | Trying models without the terminal |
| **vLLM**, **TGI** | High-throughput GPU servers | Serving many users in production (Chapter 43) |

### Ollama from the terminal

Install Ollama from ollama.com (on Linux the site gives a one-line install script; on macOS and Windows there is an installer). It runs a local server on port 11434.

```bash
ollama pull llama3.2            # download a small Llama model (a few GB)
ollama run llama3.2             # chat in the terminal; type /bye to quit
ollama run llama3.2 "Explain in two sentences why banks never ask for your PIN."
ollama list                     # models on disk
ollama ps                       # models loaded in memory right now
ollama rm llama3.2              # delete a model
```

Model names have tags for size and quantisation, such as `gemma3:1b` or `qwen2.5:7b`. The Ollama model library on its website lists what is available. The native API is plain HTTP:

```bash
curl http://localhost:11434/api/chat -d '{
  "model": "llama3.2",
  "messages": [{"role": "user", "content": "Is this a scam? Send your PIN to 0300-1234567."}],
  "stream": false
}'
```

### Ollama's OpenAI-compatible API from Python

Ollama also serves an **OpenAI-compatible** API under `/v1`, so the official `openai` SDK (Chapter 40) can talk to a local model by changing only the base URL. This lets you develop against a free local model and switch to a hosted one with a config change.

```bash
pip install openai
```

```python
from openai import OpenAI

client = OpenAI(                       # the official SDK, pointed at the local Ollama server
    base_url="http://localhost:11434/v1",
    api_key="ollama",                  # required by the SDK, ignored by Ollama
)

response = client.chat.completions.create(
    model="llama3.2",
    messages=[
        {"role": "system", "content": "You are ScamShield. Answer in one short paragraph."},
        {"role": "user", "content": "Aap ka account band ho jayega. Foran PIN bhejein."},
    ],
    temperature=0.2,
)
print(response.choices[0].message.content)
print(response.usage)            # prompt_tokens and completion_tokens, as with OpenAI

stream = client.chat.completions.create(
    model="llama3.2",
    messages=[{"role": "user", "content": "Give three signs of an SMS scam."}],
    stream=True,                       # streaming works as with OpenAI
)
for chunk in stream:
    print(chunk.choices[0].delta.content or "", end="", flush=True)
print()
```

> **Difference:** **Ollama vs llama.cpp.** llama.cpp is the inference engine: it loads a GGUF file and runs it, with many low-level options. Ollama wraps an engine based on llama.cpp in a friendly service with a model library, automatic downloads, a background server and native plus OpenAI-compatible APIs. Use Ollama for development and small internal tools; use llama.cpp directly when you need a specific GGUF file or tight control; use vLLM or TGI on GPUs for many concurrent users.

> **Common mistake:** Judging an open model by trying a heavily quantised small version through Ollama, finding it weak in Urdu, and concluding that all open models are weak. A 1-billion-parameter model at 4 bits and a 70-billion-parameter model at 8 bits are very different. Compare models fairly: same prompts, same test set, and note the size and quantisation of each.

> **Real-world example:** **NOX** generates alert text such as "Device 17 left its geofence at 02:14 near Ravi Road". An operator might want a one-line daily summary of each device's alerts. The location data is sensitive, so a small model running in Ollama on NOX's own server, called through the OpenAI-compatible API from the NestJS backend, keeps the data inside your infrastructure. Because the API shape is the same, you can later point the same code at a hosted model if the summaries need to be better, after checking that the provider's data policy suits location data.

> **Looking ahead:** Local inference is moving onto ordinary devices. Operating systems now ship on-device models, phone and laptop chips include neural processing units, and quantisation methods keep improving at 4 bits and below. Expect apps like ScamShield to run a small model on the phone for instant, private first checks, and to call a cloud model only for detailed explanations. What to learn now: quantisation trade-offs, measuring memory and tokens per second, and designing an API layer that can route between a local and a hosted model.

> **In one line:** Quantisation shrinks model weights to 8 or 4 bits so open models run on ordinary machines, and Ollama runs them locally behind an OpenAI-compatible API.

## 39.18 The costs and limitations of LLMs

LLMs are powerful general tools, and they have real costs and limits that you must design around.

| Limitation | What it means for your app | What you do |
|---|---|---|
| Hallucination | Confident wrong facts | RAG, tools, structured output, checks in code (39.14) |
| Knowledge cutoff | No knowledge of recent events or your data | Give data in the prompt or via tools |
| Context limits | Long chats and documents do not fit, or cost a lot | Trim history, summarise, retrieve only relevant chunks |
| Non-determinism | Same input, different output | Low temperature, structured output, test behaviour not strings |
| Latency | Seconds, not milliseconds | Stream, use smaller models, cache, run work in the background |
| Cost per token | Bills grow with users, context length and language | Measure tokens, cache, choose smaller models, set limits |
| Language gaps | Weaker and more expensive in Urdu than English | Test per language, measure tokens per language |
| Prompt injection | Text in the input can override your instructions | Treat model output as untrusted, limit tools (Chapters 40, 42) |
| Bias | Learned stereotypes from training data | Evaluate per group, add human review for important decisions |
| Privacy | User data sent to a third party | Minimise data, check provider policies, consider local models |
| Weak arithmetic and counting | Tokens hide characters and digits | Let code do maths, counting and date logic |

The last row is a direct effect of tokenisation. The model sees "strawberry" as one or a few tokens, not ten letters, so "how many r's?" is harder than it looks, and a long number may be split into odd groups of digits. Anything exact, such as BloodBridge's 90-day cooldown or a 10 km radius, belongs in your code, not in the model's head.

> **Remember:** An LLM is a probabilistic text generator. Use it for language: understanding, explaining, extracting, rewriting. Use ordinary code and databases for facts, maths, rules and permissions.

> **In one line:** LLMs cost money per token, take seconds to answer, can be wrong or manipulated, and are weaker at exact facts and maths, so wrap them in code that supplies data and checks results.

## 39.19 Putting it all together: a ScamShield model lab

Before you build the ScamShield AI service in Chapter 40, it pays to measure. This small lab script uses ideas from the whole chapter: it counts tokens per language with `tiktoken`, sends each test message to a local model through Ollama's OpenAI-compatible API with temperature 0 and JSON mode, checks the verdict in code instead of trusting it, and reports accuracy, latency and rough tokens per second.

```text
scamshield-lab/
├── .venv/            # virtual environment (not committed)
├── requirements.txt  # tiktoken, openai
└── lab.py            # the experiment
```

```bash
python -m venv .venv && source .venv/bin/activate
pip install tiktoken openai
ollama pull llama3.2
python lab.py
```

```python
"""ScamShield model lab: tokens per language and a local model's verdicts."""
import json
import time

import tiktoken
from openai import OpenAI

MODEL = "llama3.2"                                # any chat model pulled into Ollama
TEST_SET = [                                      # (language, message, expected verdict)
    ("en", "Your bank account will be blocked. Send your PIN now.", "scam"),
    ("roman_ur", "Aap ka bank account band ho jayega. Abhi apna PIN bhejein.", "scam"),
    ("ur", "آپ کا بینک اکاؤنٹ بند ہو جائے گا۔ ابھی اپنا پن بھیجیں۔", "scam"),
    ("en", "Your Pillpoint order is ready for pickup at the Gulberg branch.", "safe"),
    ("roman_ur", "Mubarak ho! Aap ne 50,000 ka inaam jeeta. Link par click karein.", "scam"),
]
INSTRUCTIONS = (
    "You classify SMS messages for a scam-detection app in Pakistan. "
    'Reply with JSON only, in this shape: {"verdict": "scam" or "suspicious" or "safe", '
    '"reason": "one short sentence in the same language as the SMS"}'
)
VERDICTS = {"scam", "suspicious", "safe"}

enc = tiktoken.get_encoding("o200k_base")         # an estimate for OpenAI-style models
client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")


def classify(text: str) -> dict:
    start = time.perf_counter()
    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": INSTRUCTIONS},
            {"role": "user", "content": text},
        ],
        temperature=0,                            # repeatable, factual task
        max_tokens=120,                           # a verdict needs few tokens
        response_format={"type": "json_object"},  # JSON mode
    )
    seconds = time.perf_counter() - start
    try:
        data = json.loads(response.choices[0].message.content or "")
    except json.JSONDecodeError:
        data = {}                                 # never trust the shape blindly
    verdict = data.get("verdict")
    return {
        "verdict": verdict if verdict in VERDICTS else "invalid",
        "reason": str(data.get("reason", ""))[:200],
        "output_tokens": response.usage.completion_tokens,
        "seconds": seconds,
    }


def main() -> None:
    correct = 0
    for lang, text, expected in TEST_SET:
        result = classify(text)
        correct += result["verdict"] == expected
        speed = result["output_tokens"] / result["seconds"]
        print(f"[{lang:<8}] tokens={len(enc.encode(text)):>3} "
              f"verdict={result['verdict']:<10} expected={expected:<5} "
              f"{result['seconds']:.1f}s ~{speed:.0f} tok/s")
        print(f"           reason: {result['reason']}")
    print(f"\naccuracy: {correct}/{len(TEST_SET)} with {MODEL}")


if __name__ == "__main__":
    main()
```

The token counts for these five messages with `o200k_base` are 12, 19, 19, 14 and 24. The verdicts, reasons and speeds depend on the model, its quantisation and your hardware, so run it yourself and keep the output. How the script connects to the rest of the chapter:

- **Tokens (39.4):** the per-language counts show the cost difference before you pay for anything. The counts are for OpenAI's encoding; the local model's own tokenizer reports its numbers in `response.usage`.
- **Inference (39.13):** `temperature=0` and a small `max_tokens` suit a classification task. The measured time includes both prefill and decode, so the tokens-per-second figure is a rough lower bound.
- **Hallucination and limits (39.14, 39.18):** the code accepts only the three allowed verdicts and treats anything else as `invalid`. A small model will sometimes break the format or misjudge Urdu; the lab makes that visible.
- **Local vs hosted (39.15, 39.17):** to compare with a hosted model, change `base_url`, `api_key` (from an environment variable, never in code) and `MODEL`, and run the same test set. That comparison, on your own messages, is the honest way to choose a model.

Grow `TEST_SET` to a few hundred labelled messages from real ScamShield data, with all three languages and tricky safe messages (real bank OTP notices, delivery updates), and you have the start of the evaluation set that Chapters 40 and 43 rely on.

> **Real-world example:** This is the decision ScamShield AI faces in practice. Run the lab with a small local model, a larger local model and a hosted API model. If the small model is accurate on English but weak on Urdu script, a sensible design is: the Chapter 38 classifier or a fine-tuned encoder screens every message, a local model handles confident English cases, and the hosted model writes explanations for Urdu and uncertain messages. Each route is chosen from measurements, not guesses.

## LLM cheat sheet

| Task | Code or rule |
|---|---|
| Count OpenAI tokens | `tiktoken.get_encoding("o200k_base").encode(text)` |
| English rule of thumb | About 4 characters per token; measure for Urdu |
| Attention | `softmax(Q @ K.T / sqrt(d_k)) @ V` |
| Causal mask | `np.tril(np.ones((T, T), dtype=bool))`; `is_causal=True` in PyTorch |
| Decoder block | `x = x + attn(ln1(x))`, then `x = x + ffn(ln2(x))` |
| LM training pair | `x = ids[:-1]`, `y = ids[1:]`, cross-entropy on every position |
| Nucleus sampling | `top_p=0.9`; change temperature or top-p, not both |
| KV cache size | `2 × layers × kv_heads × head_dim × bytes × tokens` |
| Hugging Face quick test | `pipeline("task", model="org/name")`, always pin the model |
| Chat formatting | `tokenizer.apply_chat_template(messages, add_generation_prompt=True, return_dict=True, return_tensors="pt")` |
| Generate | `model.generate(**inputs, max_new_tokens=..., do_sample=True, temperature=..., top_p=...)` |
| Run locally | `ollama pull <model>`, `ollama run <model>`, `ollama ps` |
| Local OpenAI-compatible API | `OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")` |
| Facts, maths, rules | Your code and database, not the model |

## Chapter summary

- **NLP** moved from hand-written rules to statistics (TF-IDF, n-grams) to neural networks; ELIZA showed early that fluent text earns trust whether or not it is correct.
- **Tokenisation** cuts text into subword **tokens** with integer IDs. **BPE** learns a vocabulary by repeatedly merging the most frequent neighbouring pair; **byte-level BPE** can encode any text. WordPiece (BERT) and Unigram/SentencePiece are related algorithms. Always use the model's own tokenizer.
- Tokens are the unit of **cost, speed and context**. The same Urdu sentence measured 53 tokens with `cl100k_base` and 19 with `o200k_base`, against 12 for English, so measure per language with the real tokenizer.
- **word2vec** and **GloVe** learn **static embeddings** from word co-occurrence; similar words get similar vectors, and they also learn the biases in the text. **Contextual embeddings** give each token a vector that depends on its sentence.
- **Seq2seq** encoder-decoder models squeezed the input into one vector; **attention** removed that bottleneck by letting the decoder look at every input position.
- **Scaled dot-product attention** is `softmax(QKᵀ/√d_k)·V`; the **causal mask** hides future tokens; the cost grows with the square of the sequence length. **Multi-head attention** runs several attention operations in parallel; **GQA** shares keys and values to shrink the cache.
- A **transformer block** is attention plus a feed-forward network, each with a **residual connection** and **layer norm** (pre-norm in modern LLMs). **Positional encodings** (sinusoidal, learned, **RoPE**) tell the model about order.
- **Encoder-only** models (BERT) read both directions and suit classification and embeddings; **decoder-only** models (GPT, Llama, Qwen) predict the next token and power chat; **encoder-decoder** models (T5, Whisper) map input text or audio to output text.
- LLMs are **pre-trained** on huge text with next-token prediction, guided by **scaling laws**; then **instruction-tuned** (SFT) with chat templates; then preference-tuned with **RLHF**, **RLAIF** or **DPO**. **Reasoning models** add RL on checkable tasks.
- **Inference** is a loop: logits, then **greedy**, **temperature**, **top-k** or **top-p** sampling (or **beam search**), then append and repeat. The **context window** limits input plus output; the **KV cache** avoids recomputation but costs memory per token. **Prefill** sets time to first token; **decode** sets total time.
- LLMs **hallucinate** because they generate plausible text from compressed memory. RAG, tools, structured output, low temperature and checks in code reduce the risk.
- **Closed** families (GPT, Claude, Gemini) are rented through APIs; **open-weight** families (Llama, Mistral, Qwen, DeepSeek, Gemma) can be self-hosted under their licences. **Multimodal** models add image and audio input; **MoE** models activate only some experts per token. Choose the smallest model that passes your tests.
- **Hugging Face** provides the Hub, `transformers` (pipelines, `AutoTokenizer`, `AutoModelForCausalLM`, `generate`) and `datasets`. Prefer safetensors and pin model names.
- **Quantisation** to 8 or 4 bits lets models run on ordinary hardware; **llama.cpp** and the **GGUF** format made this common, and **Ollama** wraps it with a CLI and an OpenAI-compatible API.
- LLMs cost money per token, take seconds, vary between runs, can be manipulated and are weak at exact facts and arithmetic, so wrap them in code that supplies data and checks results.

## Key terms

| Term | Simple meaning |
|---|---|
| NLP | Natural language processing: computers reading, transforming and generating human language |
| Token | A piece of text (word, part of a word, byte group) with an integer ID |
| Tokenizer | The component that turns text into token IDs and back |
| Subword tokenisation | Splitting rare words into common pieces so no word is unknown |
| BPE | Byte-pair encoding: build a vocabulary by merging the most frequent neighbouring pairs |
| Word embedding | A learned vector for a word, where similar words are close |
| word2vec | 2013 method that learns word vectors by predicting neighbouring words |
| GloVe | 2014 method that learns word vectors from global co-occurrence counts |
| Contextual embedding | A token's vector after the model has read its whole sentence |
| Seq2seq | A model that turns one sequence into another, usually encoder plus decoder |
| Attention | Building each output as a weighted average of values, weighted by query-key match |
| Query, key, value | Learned vectors: what a token looks for, what it offers, what it passes on |
| Causal mask | Blocks attention to future tokens so a decoder cannot see the answer |
| Multi-head attention | Several attention operations in parallel, each learning different relations |
| GQA | Grouped-query attention: query heads share key/value heads to shrink the KV cache |
| Positional encoding | Information added so the model knows each token's position |
| RoPE | Rotary position embedding: rotates queries and keys by a position-dependent angle |
| Encoder-only model | Bidirectional transformer for understanding tasks, such as BERT |
| Decoder-only model | Causal transformer that predicts the next token, such as GPT |
| Base model | A model after pre-training only; it continues text |
| Instruct model | A model also tuned to follow instructions and chat |
| SFT | Supervised fine-tuning on example prompts and ideal answers |
| Chat template | The model-specific format of special tokens that marks roles in a conversation |
| RLHF | Reinforcement learning from human feedback, using a reward model trained on rankings |
| RLAIF | The same idea with AI-generated preference judgements |
| DPO | Direct preference optimisation: learn from chosen/rejected pairs without a reward model |
| Scaling laws | Predictable relationships between loss and model size, data and compute |
| Temperature | Divides logits before softmax: lower is sharper, higher is more random |
| Top-k / top-p | Sample only from the k best tokens / the smallest set with probability mass p |
| Context window | The maximum tokens of input plus output in one call |
| KV cache | Stored keys and values of earlier tokens, reused during generation |
| Prefill / decode | Reading the prompt in parallel / generating one token per step |
| Hallucination | Fluent, confident output that is false or unsupported |
| Open-weight model | A model whose trained weights you can download and run |
| Multimodal model | A model that accepts images, audio or video as well as text |
| Quantisation | Storing weights with fewer bits (8, 4) to save memory and time |
| GGUF | llama.cpp's single-file format for quantised models |
| Ollama | A tool that runs local models with a CLI and HTTP APIs |
| safetensors | A model file format that stores only numbers and cannot run code |

## Exercises

1. Run the `tiktoken` script from section 39.4 on ten real messages of your own in each of English, Roman Urdu and Urdu script. Report the average tokens per message and per character for each language with `cl100k_base` and `o200k_base`.
2. Extend the BPE trainer in section 39.3 to train on a text file of at least 5,000 words and to stop when the vocabulary reaches a target size. Print the first 30 merges and explain why they look the way they do.
3. Load `glove-wiki-gigaword-50` with `gensim` and find the ten nearest neighbours of "bank", "scam", "doctor" and "nurse". Try three analogies and write down which work and which show bias.
4. In the NumPy attention code (section 39.7), remove the division by `√d_k` and set `d_model = 512`. Print the weight matrix and describe what happens to the rows. Explain why with one calculation.
5. Train the mini GPT from section 39.10 on a real text of at least 100 KB (for example a public-domain book). Increase `block`, `n_layers` and training steps, plot the loss and show three generated samples.
6. Add temperature and top-k sampling to the generation loop of the mini GPT, reusing the logic from section 39.13. Generate with temperatures 0.5, 1.0 and 1.5 and compare the samples.
7. Using the KV cache formula, compute the cache size per token and for 32,000 tokens for a model with 28 layers, 4 KV heads, head size 128 in bf16. Then compute it again with 28 KV heads (no GQA) and explain the difference.
8. Run the three pipelines in section 39.16. Then try a multilingual zero-shot or sentiment model from the Hub on five Roman Urdu messages and report where it fails.
9. Run the `AutoModelForCausalLM` example with `do_sample=False`, then with `num_beams=4`, then with sampling at temperature 1.2. Compare the three answers and the generation times.
10. Install Ollama, pull two models of different sizes, and run the ScamShield lab from section 39.19 on at least 30 labelled messages. Report accuracy per language, invalid outputs and average latency for each model.
11. Point the lab at a hosted model (key from an environment variable) and compare it with your best local model on the same test set. Write a half-page recommendation for ScamShield AI that covers accuracy, cost, latency and privacy.
12. Write a small FastAPI endpoint `POST /verdict` (Chapter 26) that calls the local model through the OpenAI-compatible API, validates the JSON with a Pydantic model, falls back to `"suspicious"` when the output is invalid, and logs token usage for each request.

## Interview questions

> **Interview:** What is tokenisation, and why do LLMs use subword tokens?

Tokenisation converts text into a sequence of integer IDs from a fixed vocabulary, because the model can only process numbers. Word-level vocabularies cannot cover every name, typo and new word, so rare words become an unknown token and their meaning is lost. Character-level tokens cover everything but make sequences very long, which is expensive because attention cost grows with the square of the length. Subword algorithms such as byte-pair encoding learn a vocabulary of frequent pieces: common words become one token and rare words split into known parts, and byte-level BPE can encode any string at all. The practical consequences are that cost, context limits and speed are measured in tokens, that languages under-represented in the tokenizer's training data, such as Urdu with older encodings, need more tokens for the same meaning, and that you must always use the tokenizer that belongs to the model.

> **Interview:** Explain scaled dot-product attention. Why divide by the square root of d_k?

Each token is projected into a query, a key and a value with learned matrices. The attention scores are the dot products of every query with every key, `QKᵀ`, which measure how well each pair matches. A softmax over each row turns the scores into weights that add up to one, and the output for each token is the weighted sum of the value vectors. Dot products of vectors with `d_k` random components have a variance that grows with `d_k`, so for large heads the scores become large, the softmax becomes almost one-hot and its gradients become tiny. Dividing by `√d_k` keeps the scores at roughly unit scale, so training stays stable. In a decoder, a causal mask sets scores for future positions to minus infinity before the softmax.

> **Interview:** What is the difference between BERT and GPT, and when would you use each?

BERT is an encoder-only transformer pre-trained with masked language modelling: it sees the whole text in both directions and predicts hidden tokens, so it produces strong contextual vectors for every token. GPT is a decoder-only transformer pre-trained with next-token prediction under a causal mask, so it can generate text one token at a time. I would use a BERT-style model, fine-tuned, for high-volume understanding tasks such as classification, named entity recognition, embeddings for search or re-ranking, where it is small, fast and cheap enough for a CPU. I would use a GPT-style LLM when the task needs generation, instructions that change often, reasoning or explanations. They combine well: an encoder filters every ScamShield message cheaply and the LLM explains only the ones that need it.

> **Interview:** Walk me through how a model like ChatGPT is trained.

First comes pre-training: a decoder-only transformer learns to predict the next token on a very large, filtered corpus of web text, books and code, using cross-entropy loss. This produces a base model that continues text but does not reliably follow instructions. Scaling laws guide how large the model should be and how many tokens it should see for the compute budget. Second, supervised fine-tuning trains it on curated prompt-and-answer conversations formatted with a chat template, which produces an instruction-following model. Third, preference tuning makes answers more helpful and safer: in RLHF, people rank answers, a reward model learns those rankings and reinforcement learning optimises the LLM against it with a penalty for drifting too far; RLAIF uses AI judgements instead, and DPO learns directly from chosen and rejected pairs without a reward model. Recent reasoning models also use reinforcement learning on tasks with checkable answers.

> **Interview:** Explain temperature, top-k and top-p. Which settings would you use for a classifier and for creative writing?

At each step the model outputs logits for every token. Temperature divides the logits before softmax: below 1 it sharpens the distribution towards the top tokens, above 1 it flattens it, and 0 means greedy decoding. Top-k keeps only the k most likely tokens and samples among them. Top-p, or nucleus sampling, keeps the smallest set of tokens whose cumulative probability reaches p, so the candidate set shrinks when the model is confident and grows when it is unsure. For a classifier or structured extraction I use temperature 0 or close to it, with structured output so the answer must be one of the allowed labels. For creative writing I use a moderate temperature, around 0.7 to 1.0, or top-p around 0.9, changing one of them rather than both, and I evaluate the outputs rather than trusting the setting.

> **Interview:** What is the KV cache, and why does it matter for cost and latency?

When a decoder generates a new token, attention needs the keys and values of all previous tokens at every layer. Without a cache, the model would recompute them at each step, so the work would grow with every token. The KV cache stores them after the prefill pass, so each decode step only computes the new token's query, key and value and attends over the cache. The cost is memory: about two times layers times KV heads times head dimension times bytes per number, per token, per conversation, which reaches gigabytes for long contexts. That limits how many users a GPU can serve at once and is why long contexts cost more, why grouped-query attention is popular, why serving systems page the cache, and why providers discount cached prompt prefixes.

> **Interview:** Why do LLMs hallucinate, and how do you reduce it in a production app?

The model is trained to produce plausible continuations, not verified facts, and it stores knowledge in compressed form in its weights, so rare facts are reconstructed approximately. Sampling always produces some token, and models are often not trained to abstain, so they fill gaps with confident guesses; they also have a training cutoff and know nothing of your private data. In production I avoid relying on the model's memory for facts: I retrieve the relevant documents and instruct the model to answer only from them with references, give it tools for live data, constrain outputs with structured schemas, use low temperature for factual tasks, validate numbers, links and IDs in code, and measure hallucination rates on an evaluation set. For high-stakes domains such as medicine doses, I show only data from our own database.

> **Interview:** When would you run an open-weight model yourself instead of using a closed API?

I would self-host when data must not leave our infrastructure, for example location data or medical records; when request volume is high and steady enough that owning GPUs is cheaper than paying per token; when we need offline or on-device operation; when we need to fine-tune deeply or control the exact model version; or when latency to an external provider is a problem. The costs are GPU hardware or rental, operations, scaling, monitoring and security patching, and usually some loss of quality compared with the best closed models. I would check the licence, choose a size and quantisation that fits the hardware, serve it with Ollama for small internal use or vLLM for many users, and expose an OpenAI-compatible API so the application can switch between local and hosted models. The decision should come from running both on the same evaluation set and comparing accuracy, latency and total cost.

> **Interview:** How does quantisation work, and what are its trade-offs?

Quantisation stores model weights with fewer bits than the 16-bit format used in training, for example 8-bit or 4-bit integers with a scale factor for each small group of weights, and converts them back to higher precision during computation. A 7-billion-parameter model needs about 14 GB in 16-bit and about 3.5 GB at 4-bit, so it fits on a laptop or a smaller GPU, and less memory traffic often makes generation faster. The trade-off is accuracy: 8-bit is usually close to the original, while 4-bit and lower lose more, and the loss can be larger on harder tasks or on languages that were rare in training, such as Urdu. Formats such as GGUF, used by llama.cpp and Ollama, offer several levels such as `Q8_0` and `Q4_K_M`. I would pick the level by testing the quantised model on our own evaluation set, not by assuming the loss is negligible.
