# Chapter 16: How the Brain Computes

Chapters 13 to 15 showed you the parts of the brain, the neuron and how synapses learn. This chapter asks the engineer's question: how do those parts compute? A computer has a clock, a processor, separate memory and a program. The brain has none of these in the form you know. It still recognises a friend's face in a crowd faster than you can say her name, and it does this on roughly the power of a dim light bulb.

The answer matters for your daily work more than you might expect. The convolutional networks of Chapter 4 copy the way the visual cortex scans an image with many small "edge detectors". Attention, the core of the transformers in Chapter 5, has a name borrowed from psychology. Mixture-of-experts models, which switch on only part of the network for each token, follow the same rule the brain follows to save energy. When you know the original, you can tell which parts of an AI system are a real copy of biology, which are a loose metaphor, and which are pure engineering.

This chapter also brings you close to the edge of what science knows. Some ideas here are settled: neurons in the visual cortex really do respond to edges at particular angles. Others, such as predictive coding and criticality, are serious theories with good evidence but no agreement yet. They are marked clearly. You will build each idea in small NumPy programs: a convolution by hand, a predictive-coding loop, a branching process and a power calculation that compares a brain with a GPU.

**What you will learn in this chapter**

- How the brain's way of computing differs from a CPU and a GPU
- The six layers of the cortex and which layers receive input, send output and carry feedback
- Cortical columns and maps, and what Mountcastle, Hubel and Wiesel found
- Receptive fields, simple cells and complex cells, and how they lead to convolution and pooling
- The visual pathway from the eye to the temporal lobe, and why it inspired CNNs
- Attention in the brain compared with attention in transformers
- Predictive coding, a leading theory that the brain passes on only its errors
- Why one neuron, with its dendrites, can act like a small network
- Brain waves and what an EEG really measures
- Criticality and neural avalanches, and the link to stable training in deep networks
- Why the brain runs on about 20 watts, with a worked brain vs GPU power calculation
- How each idea maps to CNNs, attention, sparse models and energy-efficient AI

> **Analogy:** Picture the brain as a large **news agency**. Thousands of local reporters (neurons in the early visual cortex) each watch one small street corner. A reporter does not describe everything; she reports one kind of event, such as "a vertical edge moved here". Regional editors (higher areas) combine many reports into stories: "a person is walking towards the shop". Editors also phone back down to the reporters with what they expect to happen next. Phone calls cost money, so a reporter only calls in when something differs from what the editor expected. We will come back to this agency throughout the chapter: reporters are receptive fields, editors are higher areas, expectations are predictions, and the phone bill is the brain's energy budget.

## 16.1 Computing without a clock

Before you look at any brain part, it helps to list how the brain's style of computing differs from the computers you program. Volume 1, Chapter 1 explained how a CPU fetches and runs instructions one after another, driven by a clock that ticks billions of times per second. The brain works on very different terms.

| Property | CPU or GPU | Brain |
|---|---|---|
| Speed of one part | A transistor switches in well under a nanosecond | A neuron fires at most a few hundred times per second |
| Number of parts working at once | Thousands of GPU cores | About 86 billion neurons (approximate), all active in parallel |
| Clock | One global clock | No global clock; each neuron fires when its input is enough |
| Memory | Separate from compute (RAM, VRAM) | Stored in the synapses, inside the compute |
| Signals | Exact binary numbers | Spikes (all-or-nothing pulses) plus analogue voltages |
| Program | Written by a person | Grown and learned; no separate program |
| Errors | One flipped bit can crash a program | Neurons die every day and the system keeps working |
| Power | A data-centre GPU draws hundreds of watts | The whole brain uses about 20 W (approximate) |

The surprising row is the first one. A single neuron is about a million times slower than a transistor. The brain still wins at many tasks because it uses huge parallelism, keeps memory next to computation and sends signals only when they carry news. Keep these three ideas in mind. They return in every section.

> **Difference:** **Serial vs parallel computation.** A CPU core runs one instruction stream very fast, step by step. A GPU runs the same instruction on thousands of numbers at once. The brain is parallel in a different way: billions of neurons run different "programs" at the same time, with no shared clock and no central controller. A GPU is closer to the brain than a CPU, but it still moves numbers back and forth from a separate memory on a fixed clock.

> **In one line:** The brain computes with massive parallelism, memory stored inside the compute and rare spikes, instead of a fast clock, a separate memory and a stored program.

**Brain → AI bridge:** This list explains the shape of modern AI hardware. GPUs won deep learning because they are parallel (Chapter 4, section 4.20). The remaining gaps, separate memory and dense, always-on computation, are what neuromorphic chips try to close (Chapter 17).

## 16.2 The six layers of the cortex

The **cortex** (also called the cerebral cortex or neocortex) is the thin, folded outer sheet of the brain that you met in Chapter 13. It is only about 2 to 4 millimetres thick (approximate), but it holds most of the neurons that do perception, planning and language. If you cut through it and look under a microscope, you see that it is made of **six layers** stacked like the layers of a cake. Neuroscientists number them with Roman numerals from the outside in: layer I at the surface, layer VI at the bottom, next to the white matter (the bundles of wires that connect brain areas).

```text
   surface of the brain
  +----------------------------------------------------------+
  | I    few cell bodies; mostly wires and the tips of        |
  |      dendrites (input branches) from cells below          |
  +----------------------------------------------------------+
  | II/III  talk to OTHER cortical areas  ----> next area    |
  |         (feedforward to higher areas, and sideways)      |
  +----------------------------------------------------------+
  | IV   main INPUT layer  <---- thalamus (sensory relay)     |
  |      thick in vision and touch areas                     |
  +----------------------------------------------------------+
  | V    main OUTPUT layer ----> brainstem, spinal cord,     |
  |      large pyramidal cells   basal ganglia               |
  +----------------------------------------------------------+
  | VI   FEEDBACK layer   ----> back to the thalamus         |
  +----------------------------------------------------------+
   white matter (long-distance wires)
```

Each layer has a typical job:

| Layer | Main job | Plain words |
|---|---|---|
| I | Wiring layer | A mat of fibres where feedback from higher areas meets the tips of dendrites |
| II/III | Talk to other cortex | Send results to the next area and to neighbours |
| IV | Input | Receive fresh sensory data from the **thalamus**, the brain's relay station for the senses |
| V | Output | Send commands out of the cortex, for example to the muscles through the spinal cord |
| VI | Feedback to thalamus | Tell the thalamus what to pass on next |

The layers are not the same everywhere. Layer IV is thick in the primary visual cortex, where a lot of sensory input arrives. In the primary motor cortex, which sends commands to the muscles, layer IV is so thin that older textbooks called it absent, while layer V is large. The cortex reuses one basic plan and changes the thickness of each layer to suit the job.

Information also flows in a typical loop inside one patch of cortex. Input from the thalamus enters layer IV, moves up to layers II/III, then down to layer V and out, with layer VI sending a copy back to the thalamus. Researchers call this repeated wiring pattern a **canonical microcircuit**: a small circuit that seems to repeat across the cortex with variations.

```text
   thalamus ---> IV ---> II/III ---> other cortical areas
                  ^         |
                  |         v
                  |         V  ---> out of the cortex (actions)
                  |         |
                  +---- VI <+  ---> back to the thalamus (feedback)
```

> **Difference:** **Cortical layers vs neural network layers.** In a neural network a "layer" is one step of computation, and data flows from layer 1 to layer 2 to layer 3. The six cortical layers are not six steps. They all sit inside the same patch of cortex and work together, more like the departments of one office. The brain's equivalent of a network's "next layer" is the next cortical *area*, for example V1 to V2. A deep network with 50 layers is closer to 50 areas in a chain than to one patch of cortex.

> **Common mistake:** Saying that "a CNN has layers because the cortex has six layers". The word "layer" is shared, but the meaning is different. CNN layers are inspired by the chain of visual *areas* (section 16.5), not by the six anatomical layers. When you teach this, keep the two words apart: "cortical layer" for anatomy, "network layer" for a step of computation.

> **In one line:** The cortex is a six-layer sheet in which layer IV takes input, layers II/III talk to other areas, layer V sends output and layer VI sends feedback.

**Brain → AI bridge:** The separation of feedforward input (layer IV), output (layer V) and feedback (layers I and VI) has no direct copy in standard CNNs or transformers, which are mostly feedforward at inference time. The closest AI ideas are skip connections (Chapter 4) and models with top-down feedback, such as the predictive-coding networks in section 16.7.

## 16.3 Columns and maps

If you push a thin recording wire straight down through the cortex, from layer I to layer VI, you find that the neurons along the way often respond to the same kind of input. Neurons in a vertical cylinder seem to work as a team. This team is called a **cortical column**.

> **From the past:** In 1957 the American neuroscientist **Vernon Mountcastle** of Johns Hopkins University published his recordings from single neurons in the touch area (the somatic sensory cortex) of cats, in the *Journal of Neurophysiology*. When his electrode went straight down, perpendicular to the surface, the neurons it met all responded to the same kind of touch, for example light touch on the skin or deep pressure, from the same part of the body. When the electrode went in at a slant, it crossed from one kind of response to another. Mountcastle proposed that the cortex is built from vertical columns, each handling one kind of input. The lesson for engineers is that a good structural guess, built from careful measurements, can organise a whole field for decades, even while people still argue about its details.

Neuroscientists talk about columns at two sizes:

| Unit | Rough size | What it is |
|---|---|---|
| Minicolumn | A thin chain of roughly a hundred neurons (approximate) | The smallest vertical group, seen under the microscope |
| Column | A fraction of a millimetre wide, many minicolumns | A group of neurons that share a response property, such as the same eye or the same edge angle |

Columns sit side by side in **maps**. A map means that neighbouring places in the cortex handle neighbouring things in the world:

- **Retinotopic map** (vision): neighbouring spots in the primary visual cortex respond to neighbouring spots in what you see.
- **Somatotopic map** (touch): the touch cortex holds a distorted drawing of the body, with large areas for the lips and fingers and small areas for the back.
- **Tonotopic map** (hearing): the hearing cortex is laid out from low to high sound frequencies, like the keys of a piano.

In the visual cortex, Hubel and Wiesel later found two kinds of columns sharing the same sheet. **Orientation columns** group neurons that prefer edges at the same angle. **Ocular dominance columns** group neurons that respond more to the left eye or more to the right eye. Every small patch of cortex holds a full set of angles for both eyes, so every spot in the visual world gets the full set of detectors.

```text
  one small patch of primary visual cortex (seen from above)

   left eye   right eye  left eye   right eye
  +---------+---------+---------+---------+
  |  |  /   |  -  \   |  |  /   |  -  \   |   each symbol = a column of
  |  -  \   |  |  /   |  -  \   |  |  /   |   cells that prefer edges at
  +---------+---------+---------+---------+   that angle
   <------- one full set of angles ------->
            and both eyes
```

> **Note:** Columns are not as tidy as the diagram. Some animals with good vision, such as many rodents, have orientation-tuned neurons mixed together without clear orientation columns. A well-known review argued that the column may be "a structure without a function". The safe statement is that the cortex shows columnar organisation in many places, and scientists still debate how important it is for computation.

**Theory, not fact:** Jeff Hawkins and his company Numenta proposed, in the book *A Thousand Brains* (2021), that every cortical column builds its own full model of objects and that perception is a vote between columns. It is an interesting engineering idea but not an accepted account of how the cortex works.

> **In one line:** The cortex is organised into vertical columns of neurons that share a preference, laid out in maps where neighbours in the brain stand for neighbours in the world.

**Brain → AI bridge:** A column is close to one **channel** of a CNN feature map: one detector type, repeated at every position (Chapter 4, section 4.16). A full set of orientation columns at one spot is like the vector of all channel values at one pixel of a feature map. Retinotopic maps are why CNNs keep the spatial layout of the image from layer to layer.

## 16.4 Receptive fields: V1 edge detectors and convolution by hand

Every sensory neuron listens to a small part of the world. A neuron in the visual cortex does not see the whole picture. It responds only to light in one small patch of what you see. That patch is the neuron's **receptive field**: the region of the input that can change the neuron's firing, together with the pattern it prefers inside that region.

> **The problem it solved:** By the early 1950s, Stephen Kuffler had shown that the output cells of the cat's retina (the light-sensing layer at the back of the eye) have round receptive fields with a centre and a surround: a spot of light in the centre excites the cell, and light in the ring around it inhibits it, or the other way round. Nobody knew what the visual cortex did with these dots of information. Did it simply copy them? Without an answer, vision was a black box: light went in, recognition came out, and the steps in between were a mystery. The idea of the receptive field, measured one neuron at a time, gave researchers a way to ask each neuron "what is your favourite input?"

> **From the past:** In 1958, early in their work together at Johns Hopkins University, **David Hubel** and **Torsten Wiesel** were recording from single neurons in the primary visual cortex of a cat while projecting spots of light onto a screen. For hours one cell ignored their spots. Then, as they slid a glass slide into the projector, the faint shadow of the slide's edge swept across the screen, and the cell started firing strongly. The cell did not care about spots at all. It wanted a line at one particular angle, moving through its receptive field. Their 1959 paper, "Receptive fields of single neurones in the cat's striate cortex", in *The Journal of Physiology*, began more than twenty years of work, and they shared the 1981 Nobel Prize in Physiology or Medicine (with Roger Sperry, who was honoured for separate work). The lesson: when your tests give nothing, the system may be telling you that you are asking the wrong question.

### Simple cells and complex cells

Hubel and Wiesel sorted the edge-loving neurons of the **primary visual cortex** (called **V1**, or the striate cortex) into two main kinds:

- A **simple cell** has a receptive field with separate "on" and "off" zones side by side. It fires most for a line or edge at one angle and in one exact position. Move the edge slightly and the response drops.
- A **complex cell** also prefers one angle, but it does not care exactly where the edge is inside its larger receptive field. It fires for that angle anywhere in the patch.

Their proposed wiring was simple and powerful. A simple cell gets its angle preference by adding up several retina-like inputs whose centres lie along a line. A complex cell gets its position tolerance by adding up several simple cells that prefer the same angle at slightly different positions.

```text
  retina-like "dot" cells     simple cell               complex cell

   (o) (o) (o)  in a line --> fires for a vertical  --+
                              edge HERE               |
   (o) (o) (o)  shifted   --> fires for a vertical  --+--> fires for a
                              edge one step right     |    vertical edge
   (o) (o) (o)  shifted   --> fires for a vertical  --+    ANYWHERE nearby
                              edge two steps right
```

### Maths card: a receptive field as a filter

A simple cell's receptive field can be written as a small grid of weights, called a **kernel** or **filter**. Positive weights are "on" zones, negative weights are "off" zones. The cell's response is the weighted sum of the pixels under the grid. Sliding the same grid over every position of the image and computing the sum at each one is called **convolution**.

```text
  y[i, j] = Σ_m Σ_n  K[m, n] · X[i + m, j + n]

  response at position (i, j) = sum over the kernel of
                                (kernel weight × pixel under it)
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| X | The input image, one brightness number per pixel | 0 (dark) to 1 (bright) |
| K | The kernel: the receptive field's weights | A 3 × 3 grid of values from −1 to 1 |
| m, n | Row and column inside the kernel | 0, 1, 2 for a 3 × 3 kernel |
| i, j | Where the kernel sits on the image | Any position where it fits |
| y | The response map: one "cell" per position | Large where the pattern matches |
| Σ | "Add up all of these" | |

Worked example. Take the vertical-edge kernel and a patch where the right column is bright:

```text
  kernel K            patch of X          K × X, element by element
  -1   0   1          0   0   1            0   0   1
  -1   0   1    ×     0   0   1     =      0   0   1
  -1   0   1          0   0   1            0   0   1

  y = 0+0+1 + 0+0+1 + 0+0+1 = 3   (strong response: a dark-to-bright edge)

  same kernel on a flat bright patch (all 1):  -3 + 0 + 3 = 0  (no edge)
```

Now build it in NumPy, with the loop written out so you can see every step:

```python
import numpy as np

# An 8 x 8 "image": dark on the left (0), bright on the right (1)
img = np.zeros((8, 8))
img[:, 4:] = 1.0

# A vertical-edge filter, like a V1 simple cell:
# it is inhibited by light on the left and excited by light on the right
vertical = np.array([[-1, 0, 1],
                     [-1, 0, 1],
                     [-1, 0, 1]], dtype=float)

def conv2d(image: np.ndarray, kernel: np.ndarray) -> np.ndarray:
    """Slide the kernel over the image: no padding, stride 1."""
    kh, kw = kernel.shape
    out_h = image.shape[0] - kh + 1
    out_w = image.shape[1] - kw + 1
    out = np.zeros((out_h, out_w))
    for i in range(out_h):
        for j in range(out_w):
            patch = image[i:i + kh, j:j + kw]    # what this "cell" sees
            out[i, j] = np.sum(patch * kernel)   # weighted sum of the patch
    return out

print("Vertical-edge cell responses:")
print(conv2d(img, vertical).astype(int))
print("Horizontal-edge cell responses (same image):")
print(conv2d(img, vertical.T).astype(int))
```

```text
Vertical-edge cell responses:
[[0 0 3 3 0 0]
 [0 0 3 3 0 0]
 [0 0 3 3 0 0]
 [0 0 3 3 0 0]
 [0 0 3 3 0 0]
 [0 0 3 3 0 0]]
Horizontal-edge cell responses (same image):
[[0 0 0 0 0 0]
 [0 0 0 0 0 0]
 [0 0 0 0 0 0]
 [0 0 0 0 0 0]
 [0 0 0 0 0 0]
 [0 0 0 0 0 0]]
```

The vertical-edge "cells" fire only along the edge, in columns 2 and 3 of the output, where their receptive fields straddle the dark-to-bright boundary. Cells over flat areas stay silent. The horizontal-edge cells (the same kernel turned on its side with `.T`) see no horizontal edge and stay silent everywhere. This is a population of identical cells, one per position, all sharing the same weights. In a CNN that sharing is called **weight sharing**.

### Orientation tuning

A real simple cell does not switch off the moment an edge tilts. Its firing falls gradually as the angle moves away from its favourite. Plotting the response against the angle gives a **tuning curve**. The next program shows a thin bar at angles from 0 to 180 degrees to a cell that prefers vertical bars:

```python
import numpy as np

SIZE = 9                      # stimulus and filter are 9 x 9 pixels
c = SIZE // 2                 # centre pixel
ys, xs = np.mgrid[0:SIZE, 0:SIZE] - c

def bar(angle_deg: float) -> np.ndarray:
    """A thin bright bar through the centre, tilted by angle_deg (0 = vertical)."""
    t = np.deg2rad(angle_deg)
    # distance of each pixel from a line through the centre
    dist = np.abs(xs * np.cos(t) + ys * np.sin(t))
    return (dist < 0.7).astype(float)

# A simple cell tuned to vertical bars: excited by the centre column,
# inhibited by the columns on either side (a "Mexican hat" across x)
cell = np.where(np.abs(xs) == 0, 2.0, np.where(np.abs(xs) <= 2, -0.5, 0.0))
cell -= cell.mean()          # no response to plain, even light

print("angle  response")
for angle in range(0, 181, 15):
    r = max(0.0, float(np.sum(bar(angle) * cell)))   # firing rate cannot be negative
    print(f"{angle:4d}°  {r:6.2f}  {'#' * int(round(r))}")
```

```text
angle  response
   0°   18.00  ##################
  15°    7.00  #######
  30°    1.00  #
  45°    0.00  
  60°    0.00  
  75°    0.00  
  90°    0.00  
 105°    0.00  
 120°    0.00  
 135°    0.00  
 150°    1.00  #
 165°    7.00  #######
 180°   18.00  ##################
```

The cell fires most at 0° and 180° (both are a vertical bar), less at 15° and 165°, and not at all for horizontal bars. The `max(0, ...)` line matters: a neuron cannot fire at a negative rate, so strong inhibition just means silence. This is exactly the **ReLU** activation function from Chapter 4, section 4.3.

> **Note:** Real V1 receptive fields are often modelled with **Gabor filters**: a striped wave pattern multiplied by a soft round window. In 1996 Bruno Olshausen and David Field showed that if you ask a network to describe natural photographs with as few active units as possible (a "sparse code"), it learns Gabor-like filters on its own. The first layer of a trained CNN often learns similar edge and stripe filters too.

### Complex cells as pooling

A complex cell keeps the angle but forgets the exact position. The simplest model takes the maximum over a group of simple cells:

```python
import numpy as np

vertical = np.array([[-1, 0, 1]] * 3, dtype=float)

def conv2d(image, kernel):
    kh, kw = kernel.shape
    h, w = image.shape[0] - kh + 1, image.shape[1] - kw + 1
    return np.array([[np.sum(image[i:i + kh, j:j + kw] * kernel)
                      for j in range(w)] for i in range(h)])

def edge_image(col: int) -> np.ndarray:
    """8 x 8 image that turns bright from column `col` onwards."""
    img = np.zeros((8, 8))
    img[:, col:] = 1.0
    return img

print("edge at  simple cell A  simple cell B  complex cell")
for col in (2, 3, 4, 5, 6):
    resp = np.maximum(conv2d(edge_image(col), vertical), 0)  # ReLU: rates >= 0
    a = resp[2, 1]          # simple cell A looks at one fixed spot
    b = resp[2, 4]          # simple cell B looks at another spot
    complex_cell = resp.max()   # complex cell: the strongest simple cell nearby
    print(f"col {col}      {a:5.0f}          {b:5.0f}          {complex_cell:5.0f}")
```

```text
edge at  simple cell A  simple cell B  complex cell
col 2          3              0              3
col 3          3              0              3
col 4          0              0              3
col 5          0              3              3
col 6          0              3              3
```

Each simple cell fires only when the edge is in its spot. The complex cell fires at full strength wherever the edge is. That is **max pooling** (Chapter 4, section 4.16): keep the strongest response in a neighbourhood so that small shifts do not change the result.

> **Difference:** **Simple cell vs complex cell.** A simple cell asks "is there an edge at this angle *exactly here*?" and is like one value in a convolution output. A complex cell asks "is there an edge at this angle *anywhere in this patch*?" and is like a max-pooling unit. Simple cells give precise position. Complex cells give tolerance to small shifts, which is the first step towards recognising an object wherever it appears.

> **Difference:** **Convolution vs cross-correlation.** In strict mathematics, convolution flips the kernel before sliding it. The code above does not flip, so it computes what mathematicians call **cross-correlation**. Deep learning libraries such as PyTorch also compute cross-correlation and call it "convolution". For learned kernels the difference does not matter, because the network simply learns the flipped weights. It matters when you copy a hand-made filter from a signal-processing textbook into a CNN layer.

> **Real-world example:** An online store like **Daraz** receives thousands of seller photos every day, and blurry photos make products look cheap. A simple quality check runs an edge filter over each uploaded photo and measures how strong the edges are; one popular version uses the variance of a Laplacian filter's output. Sharp photos have strong, varied edge responses; blurry ones have weak, smooth responses. The upload service could flag photos below a threshold and ask the seller to retake them. This is the V1 idea in a few lines of NumPy, and it runs before any heavy model is needed.

> **Looking ahead:** **Event cameras** (also called dynamic vision sensors) copy the retina more closely than normal cameras. Each pixel works on its own and reports only when its brightness changes, instead of sending full frames many times per second. They are already sold for industrial and research use. Expect them to appear in more drones, robots and cars where speed and low power matter, often paired with spiking networks (Chapter 17). To be ready, learn how to process streams of events instead of fixed frames.

> **In one line:** A V1 simple cell is a small filter applied at one position, a population of them is a convolution, and a complex cell that takes the strongest nearby response is max pooling.

**Brain → AI bridge:** Convolution, weight sharing, ReLU and max pooling in a CNN (Chapter 4, section 4.16) are direct engineering copies of simple cells, populations of identical cells, non-negative firing rates and complex cells. This is the closest match between brain and AI in this chapter.

## 16.5 The visual pathway, from eye to meaning

Edges are only the start. To recognise your mother's face, the brain has to combine edges into corners, corners into shapes, and shapes into a face that it knows, whatever the lighting, angle or distance. It does this through a chain of areas, each building on the one before.

```text
  light
    |
    v
  RETINA (back of the eye)     ~120 million rods + ~6 million cones (approx.)
    |                          output cells: centre-surround "dot" detectors
    |  optic nerve, about a million fibres per eye (approx.)
    v
  THALAMUS: LGN                relay station; also receives feedback from V1
    |
    v
  V1 (back of the head)        edges and bars at each angle, small fields
    |
    v
  V2                           contours, corners, simple textures
    |
    +---------------------------------------------+
    |                                             |
    v  ventral stream: "what is it?"              v  dorsal stream:
  V4                 shapes, curves, colour     MT, parietal cortex
    |                                             "where is it, how do I
    v                                             reach it?" (motion, space)
  IT (inferior temporal cortex)
                     whole objects, faces
    |
    v
  medial temporal lobe and memory: "that is my mother"
```

A few terms in plain words:

- The **LGN** (lateral geniculate nucleus) is the part of the thalamus that relays signals from the eye to V1.
- **V1, V2, V4** are visual areas numbered roughly in the order signals reach them.
- **IT** (inferior temporal cortex) is the lower part of the temporal lobe, at the side of the head, where neurons respond to whole objects and faces.
- The **ventral stream** ("what" pathway) runs from V1 down into the temporal lobe and identifies objects. The **dorsal stream** ("where" or "how" pathway) runs up into the parietal lobe and handles position, motion and reaching.

Along the ventral stream, two things grow step by step. Receptive fields get **larger**: a V1 cell sees a tiny patch, while an IT cell may respond to an object almost anywhere in the central part of your view. Preferences get **more complex**: edges, then corners and curves, then parts, then whole objects. This combination of larger fields and more complex features is exactly the design of a deep CNN.

The pathway is also fast. In 1996 Simon Thorpe, Denis Fize and Catherine Marlot asked people to decide whether a briefly flashed photo contained an animal while their EEG was recorded. The brain signals for "animal" and "no animal" started to differ about 150 milliseconds after the photo appeared. With neurons that need several milliseconds per step, there is time for only a small number of steps, so the first sweep of recognition must be mostly feedforward, like a single forward pass of a network.

### A tiny hierarchy in code

The next program stacks three stages. V1 cells detect vertical and horizontal edges. Complex cells pool them. A "V2" corner cell fires only where both kinds of edge meet.

```python
import numpy as np

def conv2d(image, kernel):
    kh, kw = kernel.shape
    h, w = image.shape[0] - kh + 1, image.shape[1] - kw + 1
    return np.array([[np.sum(image[i:i + kh, j:j + kw] * kernel)
                      for j in range(w)] for i in range(h)])

def max_pool(m, size=2):
    """Complex-cell step: keep the strongest response in each size x size block."""
    h, w = m.shape[0] // size, m.shape[1] // size
    return m[:h * size, :w * size].reshape(h, size, w, size).max(axis=(1, 3))

# Stage 0, the "retina": a bright square in the lower right of a 10 x 10 scene
img = np.zeros((10, 10))
img[4:, 4:] = 1.0

# Stage 1, "V1": vertical and horizontal edge cells (+ ReLU)
v_kernel = np.array([[-1, 0, 1]] * 3, dtype=float)
v1_vert = np.maximum(conv2d(img, v_kernel), 0)
v1_horz = np.maximum(conv2d(img, v_kernel.T), 0)

# Stage 2, "complex cells": pool so small shifts do not matter
c_vert, c_horz = max_pool(v1_vert), max_pool(v1_horz)

# Stage 3, "V2": a corner cell fires only where BOTH edges are present
corner = np.maximum(c_vert + c_horz - 3, 0)   # threshold 3: one edge alone is not enough

print("pooled vertical edges:\n", c_vert.astype(int))
print("pooled horizontal edges:\n", c_horz.astype(int))
print("corner cells:\n", corner.astype(int))
```

```text
pooled vertical edges:
 [[0 0 0 0]
 [0 2 0 0]
 [0 3 0 0]
 [0 3 0 0]]
pooled horizontal edges:
 [[0 0 0 0]
 [0 2 3 3]
 [0 0 0 0]
 [0 0 0 0]]
corner cells:
 [[0 0 0 0]
 [0 1 0 0]
 [0 0 0 0]
 [0 0 0 0]]
```

The vertical edge runs down the left side of the square and the horizontal edge runs along its top. Only one pooled position holds both, the top-left corner of the square, and only the corner cell there fires. Stage 3 is again a weighted sum and a threshold, just over feature maps instead of pixels. A CNN repeats this pattern many times, and it learns the weights from data instead of having them typed in.

> **From the past:** In 2005 **Rodrigo Quian Quiroga**, Leila Reddy, Gabriel Kreiman, Christof Koch and Itzhak Fried reported in *Nature* on recordings from single neurons in the medial temporal lobe of eight patients with epilepsy at UCLA. The patients already had electrodes in their brains so that surgeons could find where their seizures started, and they agreed to look at pictures. One neuron fired for many different photos of the actress Jennifer Aniston and barely at all for other people, places or objects. Another responded to photos of Halle Berry, a drawing of her and even the letters of her name. The press called it the "Jennifer Aniston neuron". The lesson is subtle: the end of the visual pathway can be very selective and abstract, but the researchers tested only a small set of pictures, so they could not show that such a cell responds to one person and nothing else in the world.

> **Difference:** **Grandmother cell vs sparse distributed code.** A "grandmother cell" is the old, half-joking idea that one single neuron stands for one single person, such as your grandmother, and that losing it would make you forget her. A **sparse distributed code** means each concept is carried by a small group of neurons out of millions, and each neuron takes part in a few concepts. The Jennifer Aniston results fit the sparse distributed view better: a small number of highly selective cells, not one cell per concept. Embeddings in Chapter 7 are distributed codes too, but usually dense rather than sparse.

> **Difference:** **Ventral stream vs dorsal stream.** The ventral ("what") stream runs from V1 into the temporal lobe and answers "what is this object?", keeping its identity the same wherever it appears. The dorsal ("where/how") stream runs into the parietal lobe and answers "where is it and how do I act on it?", tracking position and motion. In AI terms, image classification is a ventral-stream task, while object tracking and robot grasping are closer to dorsal-stream tasks.

> **Common mistake:** Saying "a CNN works just like the visual cortex". The early layers of a trained CNN do resemble V1, and in 2014 Daniel Yamins, James DiCarlo and colleagues showed that CNNs trained to recognise objects predicted the responses of IT neurons better than earlier models. But the brain also has heavy feedback from higher to lower areas, recurrent loops, spikes, eye movements and learning that needs far fewer labelled examples. Say "CNNs copy a few key principles of the ventral stream" instead.

> **Real-world example:** **ScamShield AI**, a Flutter app with a FastAPI backend that flags scam messages, also accepts screenshots of suspicious messages. A CNN inside a vision model processes such a screenshot in the same order as the ventral stream: edges first, then letter strokes and shapes, then whole letters and logos, and finally a high-level judgement such as "this looks like a fake bank page". When the model fails on a screenshot with odd colours or very small text, the hierarchy tells you where to look: low-level features may be poor, so try cropping or enlarging the image before blaming the classifier.

> **In one line:** The visual pathway is a chain of areas, from the retina to V1, V2, V4 and IT, in which receptive fields grow larger and features grow more complex, which is the design that CNNs copied.

**Brain → AI bridge:** Kunihiko Fukushima's Neocognitron (1980) and LeCun's convolutional networks (Chapter 4, section 4.16; Chapter 12) stack convolution and pooling exactly as Hubel and Wiesel proposed, and deep CNNs extend the chain to many more stages. The brain's feedback connections, which most CNNs lack, lead to section 16.7.

## 16.6 Attention in the brain and in transformers

You cannot process everything you see at once. Right now your eyes receive the page, the room around you and the edge of your phone, but you are aware mainly of these words. **Attention**, in psychology and neuroscience, is the brain's way of choosing which inputs get the limited processing power and which are pushed into the background.

Neuroscientists separate a few kinds:

| Kind | What drives it | Example |
|---|---|---|
| Bottom-up | Something in the input stands out (it is **salient**) | A sudden flash or your own name in a noisy room grabs you |
| Top-down | Your current goal | Searching for a friend in a red shirt in a crowd |
| Spatial | A place | Watching the left side of the road before crossing |
| Feature-based | A property | Looking for anything yellow, such as a taxi |

What does attention do to neurons? Recordings in monkeys show that when an animal attends to the place or feature a neuron prefers, that neuron fires more strongly for the same input, and its responses become more reliable. Attention acts like turning up the **gain**, the volume knob, on selected neurons. Signals for this come from areas in the frontal and parietal lobes that hold the current goal.

There is also competition. When two objects fall inside one neuron's receptive field, they compete for its response, and attention tips the balance towards one of them. Robert Desimone and John Duncan called this **biased competition** in a 1995 review. A later and widely used model by John Reynolds and David Heeger (2009) describes it with **divisive normalisation**: each neuron's response is divided by the total activity of its neighbours, so responses share a fixed budget, and attention increases the share of the attended item.

### Maths card: attention as gain and normalisation

```text
  Rᵢ = gᵢ · dᵢ / (σ + Σⱼ gⱼ · dⱼ)
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| dᵢ | How strongly item i drives its neurons without attention | 0 to 10 (arbitrary units) |
| gᵢ | Attention gain on item i | 1 (ignored) to about 2 (attended) |
| σ | A small constant so the sum never divides by zero | 1 |
| Σⱼ | The sum over all items in the neighbourhood | |
| Rᵢ | The share of the response that item i gets | 0 to 1 |

Worked example: three items with drives 4 (car), 6 (bus) and 3 (rider). With no attention, the rider gets 3 / (1 + 4 + 6 + 3) = 3 / 14 ≈ 0.21. Attend to the rider with gain 2 and it gets 6 / (1 + 4 + 6 + 6) = 6 / 17 ≈ 0.35, while the bus drops from 6 / 14 ≈ 0.43 to 6 / 17 ≈ 0.35.

The next program computes that, and next to it the attention of a transformer (Chapter 5, section 5.7), where a query scores keys and a softmax turns the scores into weights:

```python
import numpy as np

objects = ["car", "bus", "rider"]
drive = np.array([4.0, 6.0, 3.0])        # how strongly each object drives its neurons

def normalised(d, gain, sigma=1.0):
    """Divisive normalisation: each response is shared out of a fixed budget."""
    g = gain * d
    return g / (sigma + g.sum())

print("Brain-style attention (gain + normalisation)")
for name, gain in [("no focus", np.array([1.0, 1.0, 1.0])),
                   ("attend rider", np.array([1.0, 1.0, 2.0]))]:
    r = normalised(drive, gain)
    print(f"  {name:12s}", "  ".join(f"{o}={v:.2f}" for o, v in zip(objects, r)))

# Transformer-style attention: one query scores three keys, softmax turns scores into weights
rng = np.random.default_rng(0)
keys = rng.normal(size=(3, 4))
query = keys[2] * 1.5                    # a query that "looks for" the rider's key
scores = keys @ query / np.sqrt(4)       # scaled dot products
weights = np.exp(scores) / np.exp(scores).sum()
print("Transformer-style attention (softmax of q·k)")
print("  weights", "  ".join(f"{o}={w:.2f}" for o, w in zip(objects, weights)))
```

```text
Brain-style attention (gain + normalisation)
  no focus     car=0.29  bus=0.43  rider=0.21
  attend rider car=0.24  bus=0.35  rider=0.35
Transformer-style attention (softmax of q·k)
  weights car=0.10  bus=0.07  rider=0.83
```

Both methods share out a fixed total, and both let a "what am I looking for?" signal change the shares. The softmax divides by a sum of exponentials, which is a kind of normalisation too. That is where the likeness ends. In the brain, attention picks a few inputs because capacity is limited and the goal comes from elsewhere in the brain. In a transformer every token computes its own query and attends to every other token, in every layer and every head at once, and the "goal" is learned from data.

> **Difference:** **Brain attention vs transformer attention.** Brain attention is a control system: a goal held in frontal and parietal areas turns up the gain on a few inputs, because the brain cannot process everything. Transformer attention is a mixing step: each token takes a weighted average of other tokens' value vectors, with weights from query-key similarity, and the model can afford to compute it for all pairs. The shared idea is "weight inputs by relevance and normalise". The name was borrowed; the mechanism was designed by engineers for machine translation (Chapter 12).

> **Common mistake:** Treating a transformer's attention weights as the model's "reasons". Because the word is the same as human attention, people assume a high weight means "the model focused on this because it mattered". Research has shown that attention weights are often a poor explanation: very different weights can give the same output, and much of the computation happens in other parts of the network. Use attention maps as a hint for debugging, not as proof of why a model decided something.

> **Real-world example:** A **school or university LMS** could use a transformer model to give first-pass marks on short written answers, with a teacher reviewing every mark. A tempting feature is to highlight the words the model "paid attention to" and show them to students as the reason for their mark. Given the common mistake above, a safer design shows the rubric points the model matched, tested against teacher-marked answers, and keeps attention maps for developers only.

> **Looking ahead:** Most vision transformers and CNNs process an image in one feedforward pass, while the brain also sends signals back down from higher areas. Research models that add top-down feedback or let a network look at an image several times, deciding where to look next, already exist. Expect more of them where accuracy on cluttered scenes matters more than speed. Learn the basics of recurrent computation and of iterative refinement now, because they come back in section 16.7.

> **In one line:** In the brain, attention turns up the gain on a few goal-relevant inputs within a shared budget; in transformers, attention is a learned weighted average computed for every token at once.

**Brain → AI bridge:** Softmax attention (Chapter 5, sections 5.7 and 5.8) shares the idea of relevance weights with a normalised total, and divisive normalisation is close to layer normalisation and softmax in spirit. Goal-driven, capacity-limited selection is closer to an agent deciding which tool to call or which document to retrieve (Chapters 7 and 8).

## 16.7 Predictive coding: the brain as a prediction machine

Here is a puzzle. In the visual system there are many connections going *backwards*, from higher areas to lower ones, as well as forwards; in some pathways the feedback fibres are thought to outnumber the feedforward ones. If vision were just a pipeline from the eye to recognition, why would the brain spend so much wiring on sending signals back?

**Theory, not fact:** One leading theory is **predictive coding**. It says that each higher area constantly predicts what the area below it should be seeing, and sends that prediction down. The lower area compares the prediction with its actual input and sends *up* only the difference, the **prediction error**. When the prediction is good, little needs to be sent. When something unexpected happens, the error is large and travels up to update the higher area's belief.

In terms of the running analogy, the editor phones each reporter with "I expect the street to look the same as a minute ago". The reporter phones back only if it does not. A quiet phone line means the editor's picture of the world is correct.

```text
     HIGHER AREA  (belief: "a vertical bar is here")
        |    ^
        |    |  prediction error goes UP (only the surprise)
        |    |
        v    |  prediction goes DOWN
     LOWER AREA   error = actual input - prediction
        ^
        |
      input from the eye
```

> **The problem it solved:** Classic feedforward models could not explain several odd facts. Some V1 cells fire for a short line but fire less when the line is made longer, extending beyond their receptive field (this is called **end-stopping**). Responses to a repeated or expected stimulus shrink, while an unexpected one gives a strong burst. And the huge number of feedback connections had no clear job. Predictive coding offered one explanation for all three: a long, straight line is predictable from its surroundings, so there is less error to send; a repeated stimulus is expected; and feedback carries the predictions.

> **From the past:** In 1999 **Rajesh Rao** and **Dana Ballard** published "Predictive coding in the visual cortex: a functional interpretation of some extra-classical receptive-field effects" in *Nature Neuroscience*. They built a hierarchical model in which feedback connections from a higher area carried predictions of lower-level activity and feedforward connections carried only the leftover errors. When they trained it on natural images, the model's units developed receptive fields like V1 simple cells, and the error units showed end-stopping and other effects seen in real neurons. The idea of perception as prediction is older, going back at least to Hermann Helmholtz's "unconscious inference" in the 1800s, but Rao and Ballard turned it into a working computational model. The lesson: a clear, runnable model makes a vague idea testable.

### Maths card: the predictive-coding loop

```text
  prediction:      x̂ = W · r
  error:           e = x − x̂
  update belief:   r ← r + η · (Wᵀ · e − λ · r)
  (slow learning:  W ← W + α · e · rᵀ)
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| x | The actual input reaching the lower area (pixels) | 9 numbers for a 3 × 3 patch |
| r | The higher area's belief: how much of each known cause is present | 2 numbers here, start at 0 |
| W | How each cause looks at the lower level (top-down weights) | 9 × 2 matrix |
| x̂ | The prediction sent down | Same shape as x |
| e | The prediction error sent up | Near 0 when the belief is right |
| η | Step size for updating the belief | 0.1 to 0.5 |
| λ | A small pull of the belief towards 0, so it stays simple | 0.01 to 0.1 |
| α | Learning rate for the weights, much slower than η | 0.001 to 0.01 |
| Wᵀ | W turned on its side: sends each error back to the causes that could explain it | |

Worked example with one pixel and one cause. Let W = 1, x = 1, r = 0, η = 0.5, λ = 0. The prediction is 0, so the error is 1 and r becomes 0 + 0.5 × 1 = 0.5. Next step: the prediction is 0.5, the error 0.5, and r becomes 0.75. Then 0.875, then 0.9375. The belief climbs towards 1 and the error halves at each step, so less and less needs to be sent up.

The code below has two causes, a vertical bar and a horizontal bar on a 3 × 3 patch. Part A shows the error shrinking while the belief settles. Part B shows a stream of frames where the belief carries over: the error is large only when the scene changes.

```python
import numpy as np

# Two "causes" the higher area knows about, as 3 x 3 patches flattened to 9 numbers
vertical   = np.array([0, 1, 0, 0, 1, 0, 0, 1, 0], dtype=float)
horizontal = np.array([0, 0, 0, 1, 1, 1, 0, 0, 0], dtype=float)
W = np.column_stack([vertical, horizontal])      # 9 x 2: how each cause looks

def infer(x, r, steps=8, eta=0.25, lam=0.05, verbose=False):
    """Predictive-coding loop: predict, compare, update the belief r."""
    for t in range(steps):
        prediction = W @ r                 # top-down: what the higher area expects
        error = x - prediction             # bottom-up: only the surprise goes up
        r = r + eta * (W.T @ error - lam * r)
        if verbose:
            print(f"  step {t}: |error| = {np.linalg.norm(error):.3f}   "
                  f"belief vertical={r[0]:.2f} horizontal={r[1]:.2f}")
    return r, error

print("A. One input (a vertical bar), starting with no belief")
x = vertical + np.random.default_rng(1).normal(0, 0.05, 9)
r, _ = infer(x, np.zeros(2), verbose=True)

print("B. A stream of frames: the belief carries over from frame to frame")
frames = ["V"] * 4 + ["H"] * 4
r = np.zeros(2)
for n, f in enumerate(frames):
    x = vertical if f == "V" else horizontal
    first_error = np.linalg.norm(x - W @ r)          # surprise when the frame arrives
    r, _ = infer(x, r)
    print(f"  frame {n} ({f}): surprise on arrival = {first_error:.2f}")
```

```text
A. One input (a vertical bar), starting with no belief
  step 0: |error| = 1.800   belief vertical=0.78 horizontal=0.25
  step 1: |error| = 0.534   belief vertical=0.90 horizontal=0.12
  step 2: |error| = 0.282   belief vertical=0.96 horizontal=0.05
  step 3: |error| = 0.166   belief vertical=0.99 horizontal=0.02
  step 4: |error| = 0.116   belief vertical=1.01 horizontal=0.01
  step 5: |error| = 0.096   belief vertical=1.02 horizontal=-0.00
  step 6: |error| = 0.089   belief vertical=1.02 horizontal=-0.00
  step 7: |error| = 0.086   belief vertical=1.02 horizontal=-0.01
B. A stream of frames: the belief carries over from frame to frame
  frame 0 (V): surprise on arrival = 1.73
  frame 1 (V): surprise on arrival = 0.03
  frame 2 (V): surprise on arrival = 0.03
  frame 3 (V): surprise on arrival = 0.03
  frame 4 (H): surprise on arrival = 1.98
  frame 5 (H): surprise on arrival = 0.04
  frame 6 (H): surprise on arrival = 0.03
  frame 7 (H): surprise on arrival = 0.03
```

In part A, the first guess wrongly includes some "horizontal", because the two bars share the centre pixel. The error pushes that belief back towards zero within a few steps. The error never reaches exactly zero because of the added noise and the small λ pull. In part B, the large numbers appear only on frames 0 and 4, when something new arrives. On every other frame the prediction is right and almost nothing would be sent upward. This is the energy argument of predictive coding: send news, not the full picture.

### Evidence and doubts

Some findings fit predictive coding well. The **mismatch negativity** is an EEG signal that appears when an odd sound breaks a repeated sequence, for example "beep beep beep boop", even when the person is not paying attention. **Repetition suppression** is the drop in response when a stimulus repeats. Some recordings show neurons whose activity looks like an error signal. Karl Friston's **free-energy principle** extends the idea into a general theory of the brain and behaviour.

**Theory, not fact:** None of this proves that the cortex is organised around separate prediction and error neurons. Many of the same results can be explained by simpler mechanisms such as neurons tiring after repeated input (adaptation). Experiments looking for dedicated error neurons in every area have given mixed results. Treat predictive coding as a strong, testable hypothesis and the free-energy principle as a broader, more debated framework.

> **Difference:** **Predictive coding vs next-token prediction.** An LLM is trained to predict the next token (Chapter 5, section 5.12), and the training error is sent backwards by backpropagation only during training. In predictive coding, prediction and error happen all the time, at every level, during perception itself, and the error travels through the same network that made the prediction. Both say "learn by predicting", but an LLM at inference time just runs forwards and sends no error anywhere.

> **Difference:** **Predictive coding vs an autoencoder.** An autoencoder (Chapter 11) squeezes the input into a small code and rebuilds it, learning by comparing the rebuilt input with the real one. Predictive coding does something similar, with r as the code and W · r as the rebuilt input. The difference is in how they run: an autoencoder computes the code in one forward pass, while predictive coding finds the code by repeating the predict-compare-update loop until the error settles.

> **Common mistake:** Writing "the brain is a prediction machine" as a fact in teaching material or product pitches. It is a popular slogan for a theory that many researchers find promising and others reject. Write "one leading theory says the brain constantly predicts its input" and you will be both accurate and harder to argue with.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could use the predictive-coding idea for fraud alerts. A model learns each customer's normal pattern, such as usual amounts, times and receivers, and predicts the next transaction. Only transactions with a large prediction error are sent to the heavier fraud model and to human reviewers. Most normal payments produce almost no "error signal" and pass quickly, which saves compute and keeps the review queue short.

> **Looking ahead:** Researchers have shown that predictive-coding networks can approximate backpropagation using only local updates; for example, James Whittington and Rafal Bogacz showed this in 2017. Separately, Meta's I-JEPA (2023) trains a vision model to predict the hidden parts of an image in an abstract feature space instead of pixels, an approach Yann LeCun has argued for. Expect more "predict in feature space" methods for video and robotics. Chapter 17 returns to learning rules that avoid full backpropagation.

> **In one line:** Predictive coding, a leading but unproven theory, says that higher areas send predictions down and lower areas send only the prediction errors up, so the brain mostly transmits surprise.

**Brain → AI bridge:** Prediction is the training signal of LLMs (Chapter 5) and of self-supervised learning in general (Chapter 2). Prediction errors also drive reinforcement learning, as with the dopamine reward prediction error of Chapter 15. Predictive-coding networks as a training method appear in Chapter 17.

## 16.8 Dendrites as mini computers

The artificial neuron of Chapter 4 adds up its weighted inputs and applies one activation function. That is called a **point neuron**, because it treats the whole cell as a single point. Real neurons are not points. A typical pyramidal neuron in the cortex (named for its triangle-shaped cell body) has a tree of **dendrites**, the branching input wires you met in Chapter 14, carrying thousands of synapses. Each branch has its own ion channels, and a branch can produce its own local electrical spike (a **dendritic spike**) when enough nearby synapses are active together.

This changes what one neuron can compute:

- Inputs that arrive close together on the **same branch** can add up more than linearly and trigger a local spike.
- Inputs spread over **different branches** add up roughly linearly at the cell body.
- So the cell behaves like a small **two-layer network**: each branch is a hidden unit with its own non-linearity, and the cell body is the output unit.

Panayiota Poirazi, Terrence Brannon and Bartlett Mel described exactly this two-layer picture in 2003, using a detailed computer model of a pyramidal neuron. In 2020 Albert Gidon, Matthew Larkum and colleagues recorded from human cortex tissue removed during surgery and found a new kind of calcium-based dendritic spike in layer II/III neurons. Its size was largest for inputs just above threshold and *smaller* for stronger inputs. That unusual shape lets a single neuron compute XOR, a function that a single point neuron cannot compute (Chapter 12 tells that story). In 2021 David Beniaguev, Idan Segev and Michael London trained deep networks to copy a detailed model of one layer V pyramidal neuron and found they needed a network with five to eight layers to match its output at millisecond precision.

```python
import itertools
import numpy as np

cases = [(0, 0), (0, 1), (1, 0), (1, 1)]
xor = [0, 1, 1, 0]

# 1. A classic "point neuron": weighted sum, then a threshold.
#    Try many weights and thresholds and count how many solve XOR.
grid = np.linspace(-2, 2, 41)
solutions = 0
for w1, w2, th in itertools.product(grid, grid, grid):
    out = [int(w1 * a + w2 * b >= th) for a, b in cases]
    solutions += out == xor
print(f"point neuron: {solutions} of {len(grid) ** 3} weight settings compute XOR")

# 2. A dendrite with a non-monotonic response, like the calcium spikes
#    Gidon and colleagues found in human cortex: strongest for input near threshold,
#    weaker again for much stronger input.
def dendrite(total_input: float) -> int:
    return int(0.5 <= total_input < 1.5)

out = [dendrite(a + b) for a, b in cases]
print("dendritic neuron:", out, "XOR" if out == xor else "not XOR")

# 3. A neuron with two dendritic branches, each with its own threshold (Poirazi-style
#    two-layer view): the soma adds the branch outputs and fires if one branch fired.
def branch(x):                    # each branch is a small sigmoid-like unit
    return int(x >= 1)

def two_branch_neuron(a, b):
    left = branch(a - b)          # left branch: excited by a, inhibited by b
    right = branch(b - a)         # right branch: excited by b, inhibited by a
    return int(left + right >= 1)

print("two-branch neuron:", [two_branch_neuron(a, b) for a, b in cases])
```

```text
point neuron: 0 of 68921 weight settings compute XOR
dendritic neuron: [0, 1, 1, 0] XOR
two-branch neuron: [0, 1, 1, 0]
```

None of the 68,921 weight and threshold settings let a point neuron compute XOR, which matches the proof in Chapter 12. A neuron with a non-monotonic dendrite, or with two branches that each do their own thresholding, computes it easily. The models in the code are cartoons, but the principle comes from real recordings.

> **Difference:** **Point neuron vs dendritic neuron.** A point neuron, used in almost every artificial network, has one weighted sum and one activation, so it can only draw one straight line through its input space. A dendritic neuron has many branches, each with its own non-linear response, so one cell can compute functions that need a hidden layer in an artificial network. The point neuron is a simplification chosen for speed and easy maths, not a faithful copy.

> **Common mistake:** Comparing "86 billion neurons" with "a model with 86 billion parameters" as if they were the same scale. A parameter is closer to one synapse, and the brain has around a hundred trillion synapses (approximate). Each real neuron may also act like a small multi-layer network. The honest statement is that the brain's computing power is hard to count, and simple neuron-to-parameter comparisons underestimate it.

> **Looking ahead:** Researchers are testing artificial networks whose units have dendrite-like branches, with the aim of learning from fewer examples or forgetting less when a new task is learned. These are research ideas, not mainstream tools at the time of writing (December 2026). Expect occasional papers rather than a sudden change in PyTorch. If you want to follow this area, learn the two-layer view above and how it relates to gating units and mixture-of-experts layers (section 16.11).

> **In one line:** Because each dendritic branch can make its own local spike, one real neuron can act like a small two-layer network, much more than the single weighted sum of an artificial neuron.

**Brain → AI bridge:** The hidden layer of an MLP (Chapter 4, section 4.4) is what a dendritic tree gives a real neuron for free. Gated units, such as the gates in LSTMs (Chapter 4, section 4.17), where one input switches another on or off, are also closer to dendritic computing than a plain weighted sum.

## 16.9 Brain waves and what EEG measures

When millions of neurons near each other receive input in the same rhythm, their tiny electrical currents add up to a signal big enough to measure through the skull. An **EEG** (electroencephalogram) records it with electrodes on the scalp; Chapter 13 described how Hans Berger recorded the first human EEG. These rhythmic signals are called **brain waves** or **neural oscillations**.

An important detail: EEG does not mainly record spikes. It mostly records the slower currents at synapses and dendrites of large pyramidal neurons that are lined up in parallel in the cortex, like many small batteries pointing the same way. A single neuron is invisible to EEG. Only large groups acting together show up, at sizes of tens of microvolts (millionths of a volt).

Brain waves are grouped into frequency bands. The borders differ a little between textbooks, so the numbers below are approximate.

| Band | Frequency (approx.) | Often seen during |
|---|---|---|
| Delta | 0.5 to 4 Hz | Deep sleep |
| Theta | 4 to 8 Hz | Drowsiness; in the hippocampus, during navigation and memory tasks |
| Alpha | 8 to 13 Hz | Relaxed and awake with eyes closed; drops when the eyes open |
| Beta | 13 to 30 Hz | Active thinking, holding a posture, preparing movement |
| Gamma | above 30 Hz | Focused processing of sensory input |

To find out how much of each band a signal holds, you split it into its frequencies with a **Fourier transform** (the FFT, a fast way to compute it). The next program makes a fake EEG trace with known rhythms, then measures the share of power in each band, once for "eyes closed" (strong alpha) and once for "eyes open" (weak alpha):

```python
import numpy as np

fs = 256                                  # samples per second, a common EEG rate
t = np.arange(0, 4, 1 / fs)               # 4 seconds of signal
rng = np.random.default_rng(42)

def fake_eeg(alpha_uv: float) -> np.ndarray:
    """A made-up EEG trace in microvolts: some theta, alpha and beta, plus noise."""
    return (5 * np.sin(2 * np.pi * 6 * t)              # theta, 6 Hz
            + alpha_uv * np.sin(2 * np.pi * 10 * t)    # alpha, 10 Hz
            + 4 * np.sin(2 * np.pi * 20 * t)           # beta, 20 Hz
            + rng.normal(0, 5, t.size))                # everything else

BANDS = {"delta": (0.5, 4), "theta": (4, 8), "alpha": (8, 13),
         "beta": (13, 30), "gamma": (30, 45)}

def band_power(signal):
    spectrum = np.abs(np.fft.rfft(signal)) ** 2      # power at each frequency
    freqs = np.fft.rfftfreq(signal.size, 1 / fs)
    total = spectrum[(freqs >= 0.5) & (freqs < 45)].sum()
    return {b: spectrum[(freqs >= lo) & (freqs < hi)].sum() / total
            for b, (lo, hi) in BANDS.items()}

for label, alpha in [("eyes closed", 20.0), ("eyes open", 4.0)]:
    print(label)
    for band, share in band_power(fake_eeg(alpha)).items():
        print(f"  {band:6s} {share:5.1%} {'#' * int(share * 50)}")
```

```text
eyes closed
  delta   0.3% 
  theta   6.2% ###
  alpha  87.3% ###########################################
  beta    4.7% ##
  gamma   1.5% 
eyes open
  delta   2.1% #
  theta  34.5% #################
  alpha  25.6% ############
  beta   29.7% ##############
  gamma   8.1% ####
```

With strong alpha, almost all the power sits in the alpha band. When alpha weakens, the other rhythms and the noise take a bigger share. Real EEG analysis adds filtering, removal of eye-blink artefacts and averaging over many windows, but band power from an FFT is the core idea.

What are brain waves *for*? Some roles are well supported: sleep stages are defined by them, and rhythms in the hippocampus are tied to memory replay during sleep (Chapter 15). **Theory, not fact:** One leading theory, "communication through coherence", proposes that two brain areas exchange information best when their gamma rhythms line up, so oscillations would act like a way of opening and closing channels. Another proposes that gamma helps bind features of one object together. Both are actively debated.

> **Difference:** **EEG vs spike recording.** A spike recording uses a fine electrode inside the brain to catch the action potentials of one or a few neurons, as in the Jennifer Aniston study. EEG uses electrodes on the scalp and records the summed slow currents of millions of neurons, with poor detail about *where* but excellent timing, down to milliseconds. One is a microphone next to a single speaker; the other is a microphone outside a stadium.

> **Common mistake:** Reading brain waves as a "clock" like a CPU clock, or reading a band as a mental state ("beta means stress"). Brain rhythms are not a timing signal that every neuron must follow, and each band appears in many states in different brain areas. Treat bands as measurements to compare between conditions, not as labels for feelings.

> **Real-world example:** A **hospital** intensive care unit may record EEG for many hours from patients at risk of seizures that show no visible signs. Nobody can read every hour by eye. A monitoring system could compute band power and rhythm changes in short windows, as in the code above, and flag sudden changes for a neurologist to review. The system's job is to sort hours into "look now" and "probably normal"; the diagnosis stays with the doctor, and the recordings are private patient data.

> **In one line:** EEG measures the summed slow currents of millions of aligned cortical neurons, and brain waves are rhythms in that signal, grouped into delta, theta, alpha, beta and gamma bands.

**Brain → AI bridge:** The FFT and band power are standard features for EEG classifiers and for the brain-computer interfaces of Chapter 17. The sine waves of a transformer's positional encoding (Chapter 5, section 5.9) also describe position with many frequencies at once, but that is a mathematical likeness, not a copy of brain rhythms.

## 16.10 Criticality: living at the edge

Imagine one neuron firing and, through its synapses, causing some others to fire, which cause others, and so on. If each active neuron causes on average fewer than one new active neuron, activity dies out quickly, and signals cannot travel far. If each causes more than one, activity grows until the whole network fires at once, as in an epileptic seizure. Between the two lies a balance point where each active neuron causes on average exactly one more. A system poised at such a balance point is called **critical**.

The number that measures this is the **branching ratio**, written σ (sigma). A cascade of activity that starts from one event and spreads until it dies out is called a **neural avalanche**, by analogy with snow avalanches and forest fires. Whether the living brain really sits at this balance point is a theory, and this section shows both the evidence and the doubts.

> **From the past:** In 2003 **John Beggs** and **Dietmar Plenz** published "Neuronal avalanches in neocortical circuits" in the *Journal of Neuroscience*. They placed slices of rat cortex, some freshly cut and some grown in culture, on a grid of 60 electrodes and recorded their spontaneous activity. Activity came in bursts that spread across the grid. Most bursts were tiny and a few were huge, and the sizes followed a **power law** with an exponent close to −3/2, the value theory predicts for a critical branching process. The branching ratio they measured was close to 1. The lesson for engineers is that a careful statistical description of "noise" can reveal structure that averages hide.

### Maths card: the branching ratio

```text
  σ = (number of neurons activated in step t + 1)
      ÷ (number of neurons active in step t)        averaged over many steps

  expected avalanche size, starting from one neuron:
      S = 1 + σ + σ² + σ³ + ... = 1 / (1 − σ)       only when σ < 1
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| σ | Average number of "children" each active neuron triggers | Measured near 1 in cortex slices |
| t | One time step, a few milliseconds of activity | |
| S | Expected total number of activations in one avalanche | 5 when σ = 0.8 |
| σ < 1 | Subcritical: activity fades | |
| σ = 1 | Critical: avalanches of all sizes | |
| σ > 1 | Supercritical: activity explodes | |

Worked example: with σ = 0.8, one neuron triggers 0.8 on average, those trigger 0.64, then 0.512, and so on. The sum is 1 / (1 − 0.8) = 5. With σ = 0.95 the sum is 20, and as σ approaches 1 the expected size grows without limit, because rare avalanches become enormous.

The next program simulates avalanches for σ = 0.8, 1.0 and 1.2. Each active neuron triggers a random number of new ones, drawn from a Poisson distribution with mean σ (Chapter 10 explains the Poisson distribution).

```python
import numpy as np

rng = np.random.default_rng(7)
MAX_SIZE = 10_000          # stop counting very large avalanches

def avalanche(sigma: float) -> int:
    """One avalanche: each active neuron activates Poisson(sigma) others next step."""
    active, size = 1, 1
    while active > 0 and size < MAX_SIZE:
        active = rng.poisson(sigma * active)   # descendants of all active neurons
        size += active
    return min(size, MAX_SIZE)

print("sigma  mean size  biggest  share > 100  share hitting cap")
for sigma in (0.8, 1.0, 1.2):
    sizes = np.array([avalanche(sigma) for _ in range(5_000)])
    print(f"{sigma:4.1f}  {sizes.mean():9.1f}  {sizes.max():7d}  "
          f"{(sizes > 100).mean():10.1%}  {(sizes >= MAX_SIZE).mean():16.1%}")

# At sigma = 1, sizes follow a power law: count avalanches in doubling size bins
sizes = np.array([avalanche(1.0) for _ in range(20_000)])
print("\nsigma = 1.0, how many avalanches of each size")
lo, prev = 1, None
while lo < 2048:
    n = int(((sizes >= lo) & (sizes < 2 * lo)).sum())
    ratio = f"{prev / n:.2f}x fewer" if prev else ""
    print(f"  size {lo:4d} to {2 * lo - 1:<4d} {n:6d}   {ratio}")
    lo, prev = lo * 2, n
```

```text
sigma  mean size  biggest  share > 100  share hitting cap
 0.8        5.2      194        0.2%              0.0%
 1.0      175.6    10000        8.2%              0.9%
 1.2     3199.9    10000       32.2%             32.0%

sigma = 1.0, how many avalanches of each size
  size    1 to 1      7293   
  size    2 to 3      4209   1.73x fewer
  size    4 to 7      2698   1.56x fewer
  size    8 to 15     1766   1.53x fewer
  size   16 to 31     1241   1.42x fewer
  size   32 to 63      856   1.45x fewer
  size   64 to 127     550   1.56x fewer
  size  128 to 255     399   1.38x fewer
  size  256 to 511     293   1.36x fewer
  size  512 to 1023    215   1.36x fewer
  size 1024 to 2047    131   1.64x fewer
```

At σ = 0.8 the mean size is 5.2, close to the 5 the formula predicts, and nothing grows past 194. At σ = 1.2 about a third of avalanches run away and hit the cap, like a seizure. At σ = 1.0 there are avalanches of every size. Each doubling of size has about 1.4 times fewer avalanches, which is what a −3/2 power law predicts (2 to the power 0.5 is about 1.41). There is no "typical" size, which is the signature of criticality.

**Theory, not fact:** The **critical brain hypothesis** says the cortex tunes itself to stay near σ = 1, because a critical network can respond to the widest range of input strengths and pass information furthest without exploding. Computer models support these benefits. But scientists still debate whether the living brain is truly critical, slightly below critical, or only looks critical. Power laws can appear in data for other reasons, and they are easy to see in noisy plots where they do not really exist.

> **Difference:** **Subcritical vs critical vs supercritical.** In a subcritical network (σ below 1), every signal fades within a few steps, so the network is stable but forgets inputs fast. In a supercritical network (σ above 1), small signals blow up into network-wide activity. A critical network (σ near 1) lets signals travel far without blowing up. Deep networks have the same three regimes, with "signal size from layer to layer" in place of σ.

> **Common mistake:** Drawing a histogram on log-log axes, seeing a roughly straight line and announcing "power law, so the system is critical". Many processes produce curves that look straight over a short range. Proper tests compare a power law against other shapes with statistical methods, and they need data spread over several orders of magnitude. The same caution applies when people claim "scaling laws" from a handful of training runs.

> **In one line:** Criticality, a theory with real but debated evidence, says the cortex keeps its branching ratio near 1, so activity neither dies out nor explodes and avalanches come in all sizes.

**Brain → AI bridge:** Weight initialisation schemes such as Xavier and Kaiming (Chapter 4, section 4.9) choose weights so that the signal neither shrinks nor grows from layer to layer, which is σ ≈ 1 for a deep network. Without it you get vanishing or exploding gradients. Normalisation layers and residual connections help keep training near this "edge" too.

## 16.11 Why the brain runs on 20 watts

The adult brain is about 2% of body weight but uses roughly 20% of the body's energy at rest, about 20 W (both figures approximate). That is less than a laptop charger. Most of this energy goes into signalling: after every spike and every synaptic event, ion pumps (Chapter 14) must push sodium and potassium back across the membrane, and that pumping costs chemical energy. David Attwell and Simon Laughlin worked out such an energy budget for the grey matter of the brain in 2001.

Because each spike is expensive, the brain cannot let many neurons fire at once. Peter Lennie estimated in 2003 that the energy budget limits the share of cortical neurons that can be strongly active at the same time to possibly fewer than 1%. The brain lives within this budget with a set of design choices that engineers now study closely:

| Design choice | What the brain does | Why it saves energy |
|---|---|---|
| Sparse activity | Only a small share of neurons is strongly active at once | Silent neurons cost little |
| Event-driven signals | A neuron sends a spike only when it has something to report | No energy wasted on "nothing changed" messages |
| No global clock | Each neuron runs at its own pace | No clock signal to drive across the whole chip |
| Memory inside compute | Weights live in the synapses, where computing happens | No shuttling of numbers between memory and processor |
| Mostly local wiring | Most connections are short | Long wires cost energy and space |
| Slow, noisy parts | Low voltages and imprecise analogue signals | Precision and speed cost energy |

> **Common mistake:** Repeating the myth that "we use only 10% of our brain". Brain imaging shows activity in every region over a day, and damage to almost any area causes problems. The true fact behind the myth is the one above: at any moment only a small share of neurons fires strongly, *because* the energy budget forces sparse activity. All of the brain is in use, just not all at once.

### Maths card: energy per operation

```text
  energy per operation  =  power ÷ operations per second      (J = W ÷ ops/s)
  energy over time      =  power × time                       (kWh = kW × h)
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| power (W) | Energy used per second | Brain ~20 W; one H100 GPU up to 700 W |
| operations per second | Basic steps per second | Brain ~10¹⁴ synaptic events (assumed); GPU ~10¹⁴ useful multiply-adds |
| J (joule) | A unit of energy; 1 W for 1 s | |
| pJ (picojoule) | A millionth of a millionth of a joule | Energy of one basic operation |
| kWh | Unit on an electricity bill: 1,000 W for one hour | Brain ~0.5 kWh per day |

Worked example: 20 W ÷ 10¹⁴ events per second = 2 × 10⁻¹³ J = 0.2 pJ per synaptic event. Over a day: 20 W × 24 h = 480 Wh = 0.48 kWh.

### A brain vs GPU power calculation

The next program compares a brain with an NVIDIA H100 SXM GPU, a common data-centre GPU for AI at the time of writing (December 2026). NVIDIA's specification lists a maximum power of up to 700 W and about 1,979 trillion BF16 operations per second "with sparsity", which means about half that, roughly 990 trillion, for ordinary dense maths. Every other number is an assumption, written next to the code so you can change it.

```python
# Brain vs GPU: a back-of-the-envelope power comparison.
# Every number below is an ASSUMPTION or a rounded public figure, not a measurement.

BRAIN_WATTS = 20            # common estimate for an adult human brain
SYNAPSES = 1e14             # ~100 trillion synapses (estimates range up to ~1e15)
FIRING_HZ = 1.0             # average spikes per neuron per second (estimates ~0.1 to a few)

GPU_WATTS = 700             # NVIDIA H100 SXM: "up to 700 W" maximum board power
GPU_FLOPS = 990e12          # ~990 TFLOPS dense BF16 (the 1,979 figure assumes sparsity)
UTILISATION = 0.4           # real jobs often reach well under peak; assume 40%
OVERHEAD = 1.5              # CPUs, network, cooling: assume 1.5x the GPU's own power

# 1. Energy per basic operation
brain_events = SYNAPSES * FIRING_HZ                 # synaptic events per second
brain_pj = BRAIN_WATTS / brain_events * 1e12        # picojoules per synaptic event
gpu_macs = GPU_FLOPS * UTILISATION / 2              # 1 multiply-add = 2 FLOPs
gpu_pj = GPU_WATTS * OVERHEAD / gpu_macs * 1e12     # picojoules per multiply-add
print(f"brain: {brain_events:.0e} synaptic events/s -> {brain_pj:.2f} pJ each")
print(f"GPU:   {gpu_macs:.1e} multiply-adds/s  -> {gpu_pj:.2f} pJ each")
print(f"ratio GPU/brain per operation: about {gpu_pj / brain_pj:.0f}x")

# 2. How sensitive is that ratio to the brain assumptions?
print("\nbrain pJ per event for other assumptions")
for syn in (1e14, 1e15):
    row = [f"{BRAIN_WATTS / (syn * hz) * 1e12:6.3f}" for hz in (0.1, 1, 5)]
    print(f"  synapses {syn:.0e}:  0.1 Hz {row[0]}  1 Hz {row[1]}  5 Hz {row[2]}")

# 3. Energy per day, which is what the electricity bill sees (kWh, not W)
day_kwh = lambda watts: watts * 24 / 1000
print(f"\none brain for a day:        {day_kwh(BRAIN_WATTS):8.2f} kWh")
print(f"one GPU (+overhead) a day:  {day_kwh(GPU_WATTS * OVERHEAD):8.2f} kWh")
cluster_w = 10_000 * GPU_WATTS * OVERHEAD
print(f"10,000-GPU cluster:         {cluster_w / 1e6:8.1f} MW = "
      f"{cluster_w / BRAIN_WATTS:,.0f} brains' worth of power")
```

```text
brain: 1e+14 synaptic events/s -> 0.20 pJ each
GPU:   2.0e+14 multiply-adds/s  -> 5.30 pJ each
ratio GPU/brain per operation: about 27x

brain pJ per event for other assumptions
  synapses 1e+14:  0.1 Hz  2.000  1 Hz  0.200  5 Hz  0.040
  synapses 1e+15:  0.1 Hz  0.200  1 Hz  0.020  5 Hz  0.004

one brain for a day:            0.48 kWh
one GPU (+overhead) a day:     25.20 kWh
10,000-GPU cluster:             10.5 MW = 525,000 brains' worth of power
```

Read the result with care. With these assumptions, one GPU multiply-add costs roughly 27 times more energy than one synaptic event. But the sensitivity table shows that the brain's number moves by a factor of 500 between the most and least generous assumptions, so the true ratio could be close to 1 or several hundred. A synaptic event and a multiply-add are also not the same thing. The reliable lessons are the totals: one GPU with its share of the server uses about 50 times the power of a brain, and a 10,000-GPU training cluster uses as much power as about half a million brains.

### Moving data costs more than maths

Why are computers so far behind? A large part of the answer is data movement. Mark Horowitz's widely cited 2014 ISSCC talk listed energy costs on a 45 nm chip:

```python
# Energy figures for a 45 nm chip from Mark Horowitz's ISSCC 2014 talk (rounded).
# Newer chips use less energy per step, but the pattern is the same.
costs_pj = {
    "32-bit integer add":      0.1,
    "32-bit float multiply":   4.0,
    "64-bit read, 8 KB cache": 10.0,
    "64-bit read, 1 MB cache": 100.0,
    "64-bit read, DRAM":       1300.0,   # the talk gives 1.3 to 2.6 nJ
}
base = costs_pj["32-bit float multiply"]
for op, pj in costs_pj.items():
    print(f"{op:25s} {pj:7.1f} pJ  {pj / base:7.2f}x a multiply")

# A 7-billion-weight model in 16-bit numbers, answering one user (batch size 1):
# every new token must read every weight once.
weights = 7e9
bytes_per_token = weights * 2
print(f"\nbytes read per token: {bytes_per_token / 1e9:.0f} GB")
```

```text
32-bit integer add            0.1 pJ     0.03x a multiply
32-bit float multiply         4.0 pJ     1.00x a multiply
64-bit read, 8 KB cache      10.0 pJ     2.50x a multiply
64-bit read, 1 MB cache     100.0 pJ    25.00x a multiply
64-bit read, DRAM          1300.0 pJ   325.00x a multiply

bytes read per token: 14 GB
```

Fetching a number from main memory cost hundreds of times more than multiplying it, and a 7-billion-weight model must read about 14 GB for every token it writes to a single user. In the brain the weight, the synapse, sits where the computing happens, so there is nothing to fetch. This is why LLM inference at small batch sizes is limited by memory bandwidth, why quantisation (Chapter 5, section 5.17) speeds models up by shrinking the bytes to move, and why neuromorphic and "in-memory computing" chips (Chapter 17) try to put the weights next to the arithmetic, as synapses do.

### Sparse models: switching on only part of the network

> **The problem it solved:** In a dense network every weight is used for every input, so making a model twice as large makes every token twice as expensive. In 1991 Robert Jacobs, Michael Jordan, Steven Nowlan and Geoffrey Hinton described "adaptive mixtures of local experts", in which a gating network chooses which small expert network handles each input. In 2017 Noam Shazeer and colleagues at Google scaled the idea to a "sparsely-gated" layer with thousands of experts, where only a few run per token. A **mixture-of-experts** (MoE) model (Chapter 5, section 5.15) follows the brain's rule: a small **router** picks a few experts for each token, and the rest stay idle.

```python
import numpy as np

rng = np.random.default_rng(3)
D, N_EXPERTS, TOP_K, TOKENS = 16, 8, 2, 1000

# A tiny mixture-of-experts layer: a router scores every expert for each token
router = rng.normal(size=(D, N_EXPERTS))
tokens = rng.normal(size=(TOKENS, D))

scores = tokens @ router                          # (tokens, experts)
chosen = np.argsort(scores, axis=1)[:, -TOP_K:]   # the top-2 experts per token
load = np.bincount(chosen.ravel(), minlength=N_EXPERTS)
print("tokens sent to each expert:", load.tolist())
print(f"share of experts used per token: {TOP_K / N_EXPERTS:.0%}")

# Compute per token is about 2 FLOPs per weight that is actually used
expert_params = 50e6                              # assume 50 million weights per expert
dense_flops = 2 * N_EXPERTS * expert_params       # a dense layer of the same total size
moe_flops = 2 * TOP_K * expert_params
print(f"dense layer: {dense_flops / 1e9:.1f} GFLOPs per token")
print(f"MoE layer:   {moe_flops / 1e9:.1f} GFLOPs per token "
      f"(all {N_EXPERTS * expert_params / 1e6:.0f}M weights stay in memory)")

# The brain at the same scale: if under ~1% of neurons are strongly active at once
print(f"brain-like activity (1% of units) is {TOP_K / N_EXPERTS / 0.01:.0f}x sparser than this MoE")
```

```text
tokens sent to each expert: [332, 311, 183, 238, 278, 218, 235, 205]
share of experts used per token: 25%
dense layer: 0.8 GFLOPs per token
MoE layer:   0.2 GFLOPs per token (all 400M weights stay in memory)
brain-like activity (1% of units) is 25x sparser than this MoE
```

The MoE layer does a quarter of the compute of a dense layer of the same size. Two warnings show up in the output. The load is uneven (332 tokens for expert 0, 183 for expert 2), so real MoE training adds a balancing loss. And every expert still sits in memory, so the model needs as much RAM or VRAM as a dense model of the same total size, even though it computes less.

> **Difference:** **Power vs energy.** Power, in watts, is how fast energy is used at one moment. Energy, in joules or kilowatt-hours, is the total used over time. A brain at 20 W running for a day uses 0.48 kWh. A GPU at 700 W that finishes a job in one minute uses about 0.012 kWh, less than a slow, low-power chip that takes an hour at 20 W (0.02 kWh). When you compare AI systems, compare energy per useful result, not only watts.

> **Difference:** **Dense model vs sparse (mixture-of-experts) model.** A dense model uses every weight for every token, so compute per token grows with model size. A sparse MoE model uses only the chosen experts, so compute per token stays small while total knowledge grows. The brain is sparse in activity (few neurons fire) as well as in connections (each neuron links to a tiny share of the others). MoE models are sparse only in which experts they use; inside each expert the maths is still dense.

> **Real-world example:** A food delivery app like **foodpanda** could tag millions of menu items with dish type, spice level and allergens. Running a large dense LLM over every item costs a lot of GPU time and energy. A cheaper design follows the brain's rules: a small, fast model handles the easy items, and only the uncertain ones go to a bigger model; an MoE model can also be used to keep compute per item low. Measure the energy per thousand items with the power-calculation code above, and choose the cheapest setup that passes your accuracy tests.

> **Looking ahead:** Electricity has become one of the main limits on building AI data centres, and chip makers now advertise performance per watt next to raw speed. Expect more MoE models, lower-precision numbers (FP8 and FP4), more memory placed next to compute, and growing interest in neuromorphic hardware. Learn to estimate energy and cost per request, as in this section, because you will be asked to justify model choices in watts and money, not only in accuracy.

> **In one line:** The brain runs on about 20 W because it keeps activity sparse, sends spikes only when there is news and stores its weights where it computes, while GPUs pay heavily for dense maths and for moving data from memory.

**Brain → AI bridge:** Sparse activation is copied by mixture-of-experts models (Chapter 5, section 5.15) and by ReLU, which sets many units to zero (Chapter 4). Fewer bytes to move is the aim of quantisation (Chapter 5, section 5.17). Event-driven spikes and memory next to compute are the goals of neuromorphic chips and spiking networks (Chapter 17).

## 16.12 Putting it all together: a brain-style event camera

Now combine the ideas of this chapter into one small pipeline. A 16 × 16 "camera" watches a shop shelf. After a few frames a person (a vertical bar) walks past. The pipeline works like the news agency: V1 simple cells detect edges, complex cells pool them, and a predictive-coding step compares each frame's features with the prediction "same as last frame". Only large errors are sent on as events.

```python
import numpy as np

def conv2d(image, kernel):
    kh, kw = kernel.shape
    h, w = image.shape[0] - kh + 1, image.shape[1] - kw + 1
    return np.array([[np.sum(image[i:i + kh, j:j + kw] * kernel)
                      for j in range(w)] for i in range(h)])

def max_pool(m, size=2):
    h, w = m.shape[0] // size, m.shape[1] // size
    return m[:h * size, :w * size].reshape(h, size, w, size).max(axis=(1, 3))

V = np.array([[-1, 0, 1]] * 3, dtype=float)       # vertical-edge simple cell
KERNELS = {"vertical": V, "horizontal": V.T}

def features(frame):
    """Retina -> V1 simple cells (+ReLU) -> complex cells (pooling)."""
    return np.stack([max_pool(np.maximum(conv2d(frame, k), 0)) for k in KERNELS.values()])

# A 16 x 16 "camera": a fixed shelf (horizontal line) plus, from frame 4, a person
# (a vertical bar) walking right one pixel per frame
frames = []
for n in range(12):
    f = np.zeros((16, 16))
    f[12, :] = 1.0                                 # the shelf never changes
    if n >= 4:
        x = 2 + (n - 4)
        f[3:10, x] = 1.0                           # the walking person
    frames.append(f)

THRESHOLD = 0.5
prediction = np.zeros_like(features(frames[0]))   # prior: "I expect nothing"
dense_total = events_total = 0
print("frame  dense values  error events  what was surprising")
for n, frame in enumerate(frames):
    feats = features(frame)
    error = feats - prediction                     # predictive coding: compare
    events = np.abs(error) > THRESHOLD             # send only big surprises
    names = [k for k, ch in zip(KERNELS, events) if ch.any()]
    print(f"{n:5d}  {feats.size:12d}  {int(events.sum()):12d}  {', '.join(names) or '-'}")
    dense_total += feats.size
    events_total += int(events.sum())
    prediction = feats                             # next guess: "same as now"

print(f"\nsent {events_total} of {dense_total} values ({events_total / dense_total:.1%})")
```

```text
frame  dense values  error events  what was surprising
    0            98             7  horizontal
    1            98             0  -
    2            98             0  -
    3            98             0  -
    4            98             9  vertical, horizontal
    5            98             0  -
    6            98            14  vertical, horizontal
    7            98             0  -
    8            98            14  vertical, horizontal
    9            98             0  -
   10            98            14  vertical, horizontal
   11            98             0  -

sent 58 of 1176 values (4.9%)
```

Walk through the output with the chapter's ideas:

1. **Frame 0:** the prior expects nothing, so the shelf is a surprise and its horizontal edges are sent once (section 16.7).
2. **Frames 1 to 3:** the shelf matches the prediction, so nothing is sent. A dense pipeline would send all 98 values every frame.
3. **Frame 4:** the person appears. Vertical edges come from the sides of the bar and horizontal edges from its top and bottom ends (section 16.4).
4. **Odd frames from 5 on:** the person moved one pixel but stayed inside the same 2 × 2 pooling block, so the complex cells did not change. This is the shift tolerance of section 16.4, seen in action.
5. **Total:** only 4.9% of the values were sent. If each sent value costs energy, as a spike does, the event-based pipeline uses about a twentieth of the communication energy (section 16.11).

> **Real-world example:** A ride-hailing app like **Careem** could save mobile data and battery with the same rule. Instead of sending the driver's GPS position every second, the phone and the server both predict the next position from the last speed and heading. The phone sends an update only when the real position differs from the prediction by more than, say, 20 metres, or when the driver stops or turns. On a straight road almost nothing is sent; at junctions the "error events" carry the news. **NOX**, a Flutter and NestJS app for live location monitoring, could use the same prediction-error rule to cut its Socket.IO traffic.

**Brain → AI bridge:** This pipeline is a hand-wired CNN front end (Chapter 4, section 4.16) followed by delta encoding, the same idea used in event cameras and spiking networks (Chapter 17). Replace the hand-made kernels with learned ones and the "same as last frame" prior with a learned predictor and you have the outline of a modern video model.

## 16.13 Brain → AI bridge

| Brain idea | AI counterpart | How close the match really is | Chapter |
|---|---|---|---|
| Massive parallelism with slow parts | GPUs, data parallelism | Partial: GPUs are parallel but clocked and separate from memory | 4 (section 4.20) |
| Cortical areas in a chain | Network layers | Loose: one network layer is closer to one area than to one cortical layer | 4 |
| Columns and retinotopic maps | Channels and feature maps of a CNN | Good in spirit | 4 (section 4.16) |
| Simple cells | Convolution with shared weights, ReLU | Close: CNNs were built from this idea | 4 (section 4.16) |
| Complex cells | Max pooling | Close | 4 (section 4.16) |
| Ventral stream hierarchy | Deep CNNs | Good for the first feedforward sweep; the brain adds feedback | 4, 12 |
| Attention as gain and normalisation | Softmax attention in transformers | Loose: shared idea of normalised relevance, different mechanism | 5 (sections 5.7, 5.8) |
| Predictive coding (theory) | Next-token prediction, self-supervised learning, predictive-coding networks | Partial: LLMs predict during training only | 5, 17 |
| Dendritic computation | Hidden layers, gated units | Partial: one real neuron is like a small network | 4 |
| Brain waves | EEG features for BCIs; sine positional encodings | Weak: a mathematical likeness only | 5, 17 |
| Criticality (theory) | Initialisation and normalisation that keep signal size stable | Good analogy, different system | 4 (section 4.9) |
| Sparse activity | Mixture of experts, ReLU sparsity | Partial: MoE is far less sparse than the brain | 5 (section 5.15) |
| Memory inside compute | In-memory and neuromorphic chips | Goal of current research | 17 |
| Event-driven spikes | Spiking neural networks, event cameras | Close in principle, still niche in practice | 17 |

## Chapter summary

- The brain computes with billions of slow, parallel units, no global clock, memory stored in synapses and rare spikes, on about 20 W.
- The **cortex** has six layers: IV receives input from the thalamus, II/III talk to other areas, V sends output and VI sends feedback. Cortical layers are not network layers; the chain of **areas** is.
- Neurons sharing a preference form **columns**, laid out in **maps** where neighbours in the brain stand for neighbours in the world (Mountcastle 1957; Hubel and Wiesel).
- A **receptive field** is the patch and pattern a neuron responds to. **Simple cells** act like convolution filters with ReLU; **complex cells** act like max pooling.
- The **ventral stream** (retina, LGN, V1, V2, V4, IT) builds larger receptive fields and more complex features step by step, the design copied by CNNs. Recognition can start within about 150 ms.
- Brain **attention** turns up the gain on goal-relevant inputs within a normalised budget. Transformer attention shares the normalised-weights idea but is a learned mixing step.
- **Predictive coding**, a leading theory, says higher areas send predictions down and lower areas send only errors up (Rao and Ballard 1999).
- **Dendrites** let one neuron act like a small two-layer network; human cortical neurons can compute XOR.
- **EEG** records summed slow currents of millions of aligned neurons; brain waves are grouped into delta, theta, alpha, beta and gamma.
- **Criticality**, a debated theory, says the cortex keeps its branching ratio near 1, producing avalanches of all sizes (Beggs and Plenz 2003), like good initialisation in deep networks.
- The brain saves energy through sparse, event-driven activity and memory next to compute. A rough calculation puts one GPU with its server share at about 50 times a brain's power, and moving data costs far more than arithmetic.
- **Mixture-of-experts** models copy sparse activation, but are much less sparse than the brain and still keep all weights in memory.

## Key terms

| Term | Simple meaning |
|---|---|
| Cortex | The thin, folded, six-layered outer sheet of the brain |
| Thalamus | A central relay station that passes sensory signals to the cortex |
| Canonical microcircuit | The wiring pattern that seems to repeat in every patch of cortex |
| Cortical column | A vertical group of neurons that share a response preference |
| Topographic map | A layout where neighbouring brain areas handle neighbouring parts of the world or body |
| Receptive field | The part of the input a neuron responds to, and the pattern it prefers there |
| V1 | The primary visual cortex, the first cortical stop for vision, full of edge detectors |
| Simple cell | A V1 neuron that prefers an edge at one angle in one exact position |
| Complex cell | A V1 neuron that prefers an edge at one angle anywhere in a small patch |
| Tuning curve | A plot of a neuron's response against a property, such as edge angle |
| Ventral stream | The "what" pathway from V1 into the temporal lobe that identifies objects |
| Dorsal stream | The "where/how" pathway into the parietal lobe for position and movement |
| Divisive normalisation | Dividing each response by the total activity nearby, so responses share a budget |
| Predictive coding | A theory that the brain sends predictions down and only errors up |
| Prediction error | The difference between the actual input and the predicted input |
| Dendritic spike | A local electrical spike in one dendritic branch |
| Point neuron | A model neuron with one weighted sum and one activation, as in artificial networks |
| EEG | Recording of the brain's summed electrical activity with electrodes on the scalp |
| Branching ratio (σ) | The average number of neurons that one active neuron sets off |
| Neural avalanche | A cascade of activity that spreads from one event until it dies out |
| Criticality | The balance point where activity neither dies out nor explodes |
| Mixture of experts | A model that routes each token to a few expert sub-networks |

## Exercises

1. Draw the six cortical layers from memory and label where input arrives, where output leaves and where feedback goes.
2. Change the `conv2d` example to use a diagonal edge kernel, for example `[[0, 1, 1], [-1, 0, 1], [-1, -1, 0]]`. Build an image with a diagonal edge and show that this kernel responds more strongly than the vertical one.
3. In the tuning-curve code, change the width of the inhibitory flanks from 2 to 1 and then to 3. How do the width and height of the tuning curve change? Explain why.
4. Write a "centre-surround" kernel like a retinal output cell (positive centre, negative ring) and apply it to an image with a small bright dot and to a large bright square. Which gives the stronger response, and why?
5. Extend the corner detector in section 16.5 to detect all four corners of the square, using flipped edge kernels.
6. In the attention code, set the rider's gain to 4. How much does the bus's share fall? Then raise σ to 20 and repeat. What does a large σ do to the effect of attention?
7. In the predictive-coding code, set `lam=0` and then `lam=0.5`. How do the final belief and the final error change? Then add a third cause, a diagonal bar, and show a frame that mixes two causes.
8. Add slow learning to the predictive-coding loop with `W += 0.01 * np.outer(error, r)`. Start from a random `W` and train on many noisy vertical and horizontal bars. Print `W` reshaped to 3 × 3 per cause after training.
9. Use the EEG code to make a 2 Hz delta-heavy "sleep" signal and show that the band-power table detects it. Then add a 50 Hz mains hum and explain why real EEG systems filter it out.
10. Run the avalanche code with σ = 0.9, 0.95 and 0.99. Compare the mean sizes with the formula 1 / (1 − σ) and explain any differences.
11. Change the assumptions in the power-calculation code to your own best estimates, citing a source for each one. Write one paragraph on how confident you are in the final ratio.
12. In the MoE code, add a simple balancing rule: if an expert has received more than its fair share of tokens so far, lower its router score. Show that the load becomes more even.
13. In the event-camera pipeline, replace the "same as last frame" prediction with "move the last frame's features one step right". Count the events again and explain the change.

## Interview questions

> **Interview:** How did neuroscience research on the visual cortex influence convolutional neural networks?

Hubel and Wiesel found in the late 1950s that neurons in the cat's primary visual cortex respond to edges at particular angles inside small receptive fields. They described simple cells, which respond to an edge at one exact position, and complex cells, which respond to the same angle anywhere in a patch, and they proposed that complex cells combine simple cells. Fukushima's Neocognitron (1980) turned this into a network of alternating feature-detecting and pooling layers, and LeCun's CNNs trained the same structure with backpropagation. In a modern CNN, a convolution with shared weights plays the role of a population of simple cells, ReLU reflects the fact that firing rates cannot be negative, and pooling plays the role of complex cells. Stacking these layers mirrors the visual pathway from V1 to IT, where receptive fields grow and features become more complex.

> **Interview:** Is a CNN a good model of the human visual system?

It is a good model of some parts and a poor model of others. Trained CNNs learn edge filters similar to V1 in their early layers, and their deeper layers predict responses of neurons in the inferior temporal cortex better than older models, as Yamins, DiCarlo and colleagues showed in 2014. But the brain has many feedback connections, recurrent loops inside each area, spikes, eye movements and attention, and it learns from far fewer labelled examples. CNNs can also be fooled by tiny pixel changes that humans do not notice. I would call a CNN a useful model of the first fast feedforward sweep of vision, not of vision as a whole.

> **Interview:** Compare attention in the brain with attention in a transformer.

In the brain, attention is a control process: because processing capacity is limited, goal signals from frontal and parietal areas increase the gain of neurons that represent the relevant location or feature, and normalisation means other inputs lose out. In a transformer, attention is a computation inside every layer: each token's query is compared with every key, a softmax turns the scores into weights that sum to one, and the output is a weighted average of value vectors. Both use relevance weights within a fixed budget. The transformer was designed by engineers for translation and borrowed the name; it has no capacity limit of the same kind and attends to everything in parallel. Attention weights are also not reliable explanations of a model's decisions.

> **Interview:** What is predictive coding, and how certain is it?

Predictive coding is a theory of how the cortex works. Each higher area predicts the activity of the area below it and sends the prediction down through feedback connections. The lower area compares the prediction with its actual input and sends up only the prediction error, which the higher area uses to update its belief. Rao and Ballard's 1999 model showed that this can explain effects such as end-stopping in V1, and EEG effects like the mismatch negativity fit the idea. But it is not settled: many results also fit simpler explanations such as neural adaptation, and evidence for dedicated error neurons is mixed. I would describe it as a leading, testable hypothesis.

> **Interview:** Why does the brain use so much less power than a GPU cluster?

There are several reasons. Activity is sparse: only a small share of neurons is strongly active at any moment, partly because each spike costs energy. Communication is event-driven: neurons send spikes only when there is something to report, with no global clock. Memory sits inside the compute, because synapses store the weights where the computation happens, while a GPU must move weights from memory, which can cost hundreds of times more energy than the arithmetic itself. The brain also uses slow, low-voltage, imprecise parts. A rough calculation with clear assumptions puts a 20 W brain against about 1 kW for one H100 GPU with its share of the server, though energy-per-operation comparisons are very uncertain.

> **Interview:** What is a mixture-of-experts model and how does it relate to the brain?

A mixture-of-experts model replaces one large feed-forward layer with many expert sub-networks and a small router that sends each token to only a few of them, often the top two. Compute per token therefore stays small while the total number of parameters can be very large. It is related to the brain's sparse activity, where only a small share of neurons fire at once and different groups handle different inputs. The differences are important: MoE models are much less sparse than the brain, each expert is internally dense, all experts still have to be held in memory, and routers need extra balancing so that some experts are not overloaded.

> **Interview:** What does criticality mean for brains and for deep networks?

A network is critical when each active unit triggers on average about one more active unit, a branching ratio near one. Below that, activity dies out quickly; above it, activity explodes, as in a seizure. Beggs and Plenz found in 2003 that activity in rat cortex slices came in avalanches with power-law sizes and a branching ratio near one, which led to the hypothesis that the brain tunes itself to criticality to maximise its dynamic range and how far information can travel. The hypothesis is still debated. In deep learning the same idea appears as keeping the signal and gradient size stable from layer to layer, which is what Xavier and Kaiming initialisation, normalisation layers and residual connections are designed to do.

> **Interview:** Why is it misleading to compare a model's parameter count with the brain's neuron count?

A parameter is a single connection weight, so the closer biological match is a synapse, and the brain has roughly a hundred trillion synapses against about 86 billion neurons. Even that understates the brain, because a real neuron's dendrites can compute non-linear functions such as XOR, so one neuron may act like a small multi-layer network; one study needed a deep network of five to eight layers to copy a single detailed cortical neuron model. Synapses also change on many timescales and come in many types. Parameter counts are useful for comparing models with each other, not with brains.
