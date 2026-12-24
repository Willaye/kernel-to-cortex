# Chapter 13: A Tour of the Living Brain

Almost every word in AI engineering was borrowed from biology. You train "neural networks" made of "neurons". Models have "attention", "memory" and "hallucinations". Agents "plan" and "reason". The people who invented these ideas were often reading about the brain when they did it. Warren McCulloch was a neuroscientist, Frank Rosenblatt was a psychologist, and the convolutional networks of Chapter 4 copy the layout of the visual system in a cat's brain. If you know the original, you understand why the copy looks the way it does, and you can see quickly what it still lacks.

The brain is also the only working proof that general intelligence is possible. It learns a language from a few years of listening, runs on about the power of a dim light bulb, keeps learning all its life without forgetting how to walk, and repairs itself after damage. No AI system does all of that today. When you hear a claim that a model "thinks like a human", you need to know what humans actually have in their heads. Otherwise you cannot judge the claim.

This chapter is the first of five in Part V, which runs from the real brain to the artificial one. Here you take a guided tour of the whole organ: its size and energy budget, its big parts, the lobes of the cortex, the deep structures underneath, the two halves, the large networks that switch on and off, and the tools scientists use to study a living brain without opening it. You need no biology background. Every term is explained the first time it appears. Chapter 14 then zooms in on the single neuron, Chapter 15 covers learning and memory, Chapter 16 shows how the brain computes, and Chapter 17 brings everything back to machines.

**What you will learn in this chapter**

- Why an AI engineer should study the brain, and which AI ideas came from it
- The brain in numbers: neurons, weight, power and energy, with code that checks the sums
- The three big parts: cerebrum, cerebellum and brainstem
- The four lobes of the cortex and what each one does
- Why the cortex is folded, and the difference between grey and white matter
- The deep structures: hippocampus, amygdala, thalamus, hypothalamus and basal ganglia
- Left and right halves: what is true and what is myth
- The large brain networks: default mode, central executive and salience
- How we know all this: lesion studies, EEG, MEG, fMRI and PET, and the statistics trap in brain imaging
- A walk through one real moment, reading a scam SMS, region by region
- A table that pairs each brain part with its rough AI counterpart, and how close each match really is

> **Analogy:** Think of the brain as a **large data centre** that runs a company's whole online service. The **brainstem** is the power and cooling plant in the basement: nobody notices it, but if it stops, everything stops within minutes. The **thalamus** is the load balancer at the entrance, which receives almost all incoming traffic and routes it to the right servers. The **cortex** is the big hall of application servers, arranged in specialised racks (the lobes). The **corpus callosum** is the fibre link between two identical server halls. The **hippocampus** is the write service that logs each new event and later copies it into long-term storage. The **cerebellum** is a dense cluster of controllers that fine-tunes every movement. We will come back to this data centre throughout the chapter, and we will also point out where the comparison breaks.

## 13.1 Why an engineer should study the brain

You can build a RAG chatbot without knowing where the hippocampus is. So why should an AI engineer spend five chapters on biology? There are four practical reasons.

1. **AI keeps borrowing from the brain.** The perceptron, convolution, reinforcement learning from reward signals, attention and spiking neural networks all started as attempts to copy something the brain does. New ideas are still coming from neuroscience.
2. **The brain shows what AI still lacks.** A child learns the word "cat" from a few examples. A brain learns new skills every day without wiping out old ones. It runs on about 20 watts. Each of these is an open problem in AI, with a name you will meet: data efficiency, continual learning and energy efficiency.
3. **It protects you from hype.** Headlines say that a model "thinks", "understands" or "has a brain". When you know what a real brain contains, you can say exactly where the comparison holds and where it is marketing.
4. **It makes you a better teacher.** Biology gives you pictures that people remember. "The hippocampus is like a write-ahead log" sticks better than a formal definition of memory consolidation.

| AI idea | Where it came from in biology | Where you learn it |
|---|---|---|
| Artificial neuron | McCulloch and Pitts' model of a nerve cell (1943) | Chapter 12, Chapter 14 |
| Weights and learning | Synapses that grow stronger with use | Chapter 4, Chapter 15 |
| Convolutional networks | Edge-detecting cells in the visual cortex | Chapter 4, Chapter 16 |
| Reinforcement learning | Reward signals carried by dopamine | Chapter 11, Chapter 15 |
| Attention | The brain's ability to focus on some inputs and ignore others | Chapter 5, Chapter 16 |
| Spiking networks, neuromorphic chips | Neurons that talk in short electrical pulses | Chapter 17 |

> **Common mistake:** Saying that a neural network is "a digital brain". A modern network is a stack of matrix multiplications with a simple function between them. A real neuron has thousands of inputs that arrive at different times, many kinds of chemical signals and a shape that changes as it learns. The brain also has dozens of specialised parts that work together. The fix is to say that neural networks are **inspired by** the brain and share a few principles with it: many simple units, learned connection strengths and layered processing. Chapter 17 lists the honest similarities and differences in detail.

> **Key idea:** Biology gave AI its first ideas, and it is still the only working example of what AI is trying to reach. Knowing both lets you see what is copied, what is missing and what is just a borrowed word.

**Brain → AI bridge:** The whole of Volume 2 sits on ideas borrowed from the brain. The artificial neuron and the perceptron are taught in Chapter 4, sections 4.2 to 4.4, and their history is in Chapter 12, section 12.3. This chapter gives you the map of the original, so the later borrowing makes sense.

> **In one line:** An AI engineer studies the brain to understand where AI's ideas came from and to see clearly what AI still cannot do.

## 13.2 The brain in numbers

Before you look at the parts, it helps to know the size of the whole system. All of these numbers are approximate. They vary from person to person, and some of them come from only a few careful studies.

| Quantity | Approximate value | What it means |
|---|---|---|
| Weight | about 1.2 to 1.4 kg | about 2% of an adult's body weight |
| Neurons | about 86 billion | nerve cells that send electrical signals |
| Non-neuron cells | about 85 billion | mostly glial cells that support neurons |
| Neurons in the cerebellum | about 69 billion | about 80% of all neurons, in a part that is about a tenth of the brain's mass |
| Neurons in the cerebral cortex | about 16 billion | the folded outer layer that handles language, planning and vision |
| Power at rest | about 20 watts | like a dim light bulb |
| Share of the body's energy | about 20% | ten times more than its share of body weight |

A **neuron** is a nerve cell. It collects signals from other cells, and when the total input is strong enough it fires a short electrical pulse to the cells it connects to. Chapter 14 explains exactly how. A **glial cell** (from the Greek word for "glue") is a support cell. Glia feed neurons, clean up waste, fight infection and wrap nerve fibres in insulation. They do not send fast electrical pulses like neurons do, but they do take part in the brain's work.

The figure of 86 billion neurons comes from a 2009 study by Frederico Azevedo, Suzana Herculano-Houzel and colleagues in Brazil. They dissolved donated brains into a soup of cell nuclei and counted samples of it. Before that study, books often said "100 billion neurons and ten times more glia". The new count found fewer neurons than that, and about one glial cell for each neuron rather than ten.

> **Difference:** **Neurons vs glial cells.** Neurons are the cells that compute and signal: they receive inputs, add them up and fire electrical pulses along long fibres. Glial cells are the support staff: they supply energy, keep the chemistry around neurons stable, insulate fibres and remove damaged cells. In the data centre picture, neurons are the servers and glia are the power supplies, cooling and cleaning crew. AI copies only the neurons. Chapter 14 explains the three main kinds of glia and why some scientists think they do more computing than we used to believe.

### Maths card: how much power does one neuron use?

The brain uses about 20 W in total. If you share that among all its neurons, you get the power budget of one neuron.

```text
P_neuron = P_brain / N

Energy per day:   E = P · t
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| P_brain | Power used by the whole brain | about 20 W |
| N | Number of neurons | about 86 × 10⁹ |
| P_neuron | Average power for one neuron (glia included in the total) | about 0.23 nW |
| t | Time | one day = 86,400 s |
| E | Energy used in that time | joules (J) |

Worked example: 20 W ÷ 86,000,000,000 = 0.000 000 000 23 W, which is 0.23 nanowatts (a nanowatt is a billionth of a watt). In one day the brain uses 20 W × 86,400 s = 1,728,000 J. One food calorie (kcal) is 4,184 J, so that is about 413 kcal, roughly a fifth of a typical adult's daily food energy.

```python
# Rough brain numbers (all approximate, from published estimates)
BRAIN_POWER_W = 20            # about 20 watts at rest
NEURONS = 86e9                # about 86 billion neurons
CEREBELLUM_NEURONS = 69e9     # about 69 billion of them in the cerebellum
CORTEX_NEURONS = 16e9         # about 16 billion in the cerebral cortex
BODY_POWER_W = 100            # a resting adult uses roughly 100 W in total
GPU_POWER_W = 700             # one large data-centre GPU can draw about 700 W

per_neuron_nw = BRAIN_POWER_W / NEURONS * 1e9      # watts -> nanowatts
print(f"Power per neuron:        {per_neuron_nw:.2f} nW")
print(f"Brain share of body:     {BRAIN_POWER_W / BODY_POWER_W:.0%}")
print(f"Cerebellum share:        {CEREBELLUM_NEURONS / NEURONS:.0%} of neurons")
print(f"Cortex share:            {CORTEX_NEURONS / NEURONS:.0%} of neurons")
print(f"One GPU = {GPU_POWER_W / BRAIN_POWER_W:.0f} brains of power")

# Energy for one day, in kilowatt-hours and in food calories (kcal)
joules_per_day = BRAIN_POWER_W * 24 * 3600
print(f"Brain per day:           {joules_per_day / 3.6e6:.2f} kWh"
      f" = {joules_per_day / 4184:.0f} kcal")
```

```text
Power per neuron:        0.23 nW
Brain share of body:     20%
Cerebellum share:        80% of neurons
Cortex share:            19% of neurons
One GPU = 35 brains of power
Brain per day:           0.48 kWh = 413 kcal
```

One large GPU draws as much power as about 35 brains, and training a frontier model uses thousands of GPUs for weeks. Chapter 16 explains how the brain manages so much with so little: most neurons are silent most of the time, and memory sits right next to computation instead of travelling across a bus.

> **Common mistake:** Believing that "we only use 10% of our brain". Brain scans show activity in every region over the course of a day, and damage to almost any area causes some loss. The brain also cannot afford idle parts: it already takes a fifth of the body's energy, and evolution does not keep expensive tissue that does nothing. What is true is that only a small share of neurons fire at any one moment. That is sparse activity, not unused tissue, and it is one of the brain's energy tricks.

> **Looking ahead:** Expect complete wiring maps of larger and larger brains. In October 2024 the FlyWire consortium published the full **connectome** (a map of every neuron and every connection) of an adult fruit fly: about 140,000 neurons and more than 50 million synapses. In April 2025 the MICrONS project published one cubic millimetre of mouse visual cortex, about 200,000 cells and over 500 million synapses, together with recordings of what those neurons did. Both projects used machine learning to trace cells in electron-microscope images. A whole mouse brain is the likely next target. If you want to work at this boundary, learn image segmentation (Chapter 11, section 11.14) and graph analysis (Chapter 11, section 11.13).

**Brain → AI bridge:** The 86 billion neurons are often compared with the parameter count of an LLM (Chapter 5). The better comparison is synapses, the connections between neurons, because a synapse plays roughly the role of a weight. The energy gap, 20 W against megawatts for a training cluster, is the starting point of neuromorphic computing in Chapter 17 and of the cost-saving methods in Chapter 9, section 9.13.

> **In one line:** The brain packs about 86 billion neurons into about 1.4 kg and runs them on about 20 watts, a fifth of the body's energy.

## 13.3 Three big parts: cerebrum, cerebellum and brainstem

Seen from the side, the brain has three big parts. Each one has a different job and a different design.

```text
 SIDE VIEW OF THE BRAIN (left side, face to the left)

                    .-----------------------.
               .---'                         '---.
             .'          CEREBRUM                 '.
            /     (two large folded halves:         \
           |       thinking, senses, language,       |
   FRONT   |       planning, voluntary movement)     |   BACK
           |                                         |
            \                                 .------'
             '.                         .----'  CEREBELLUM
               '---.            .------'       (balance,
                    '-----. .--'                smooth movement)
                          | |
                          | |  BRAINSTEM
                          | |  (breathing, heart rate,
                          | |   sleep and waking)
                          | |
                         SPINAL CORD
```

### The cerebrum

The **cerebrum** is the large upper part that you picture when you think of a brain. It is about 80% of the brain's mass. It is split into a left and a right **hemisphere** (half), joined in the middle by a thick bundle of fibres. Its outer layer, the **cerebral cortex**, is a sheet of neurons only a few millimetres thick, folded to fit inside the skull. The cerebrum handles everything we think of as the mind: seeing, hearing, touch, language, memory, planning and voluntary movement.

### The cerebellum

The **cerebellum** ("little brain" in Latin) sits at the back, under the cerebrum. It is small, about a tenth of the brain's mass, but it holds about 80% of all neurons, most of them tiny cells packed very densely. It makes movement smooth and accurate. When you reach for a cup, the cerebellum compares the movement you intended with the movement that is happening and corrects the difference many times a second. People with cerebellar damage can still move, but their movements become shaky, overshoot the target and lose their timing. The cerebellum also helps with timing and some aspects of thinking and language, which is an active research area.

**Theory, not fact:** one leading theory is that the cerebellum learns **internal models**: small predictors that forecast what your body will do next, so the brain does not have to wait for slow feedback from the muscles. There is good evidence for this in movement, but how far it extends to thinking is still debated.

### The brainstem

The **brainstem** connects the brain to the spinal cord. It has three parts, from top to bottom: the midbrain, the pons and the medulla. It runs the functions that keep you alive without thought: breathing, heart rate, blood pressure, swallowing, and the switch between sleep and waking. Almost all signals between the body and the brain pass through it. Damage here is far more dangerous than damage to the cortex, because it can stop breathing.

> **Difference:** **Cerebrum vs cerebellum.** The names sound alike but the jobs differ. The **cerebrum** is the large upper brain that decides what to do: it plans, perceives, speaks and remembers. The **cerebellum** is the small, densely packed part at the back that makes sure the action is done smoothly and on time. If the cerebrum writes the order "pick up the cup", the cerebellum does the fine timing of each muscle. In the data centre, the cerebrum is the application tier and the cerebellum is a fleet of real-time controllers.

> **Real-world example:** A ride-hailing app like **Careem** shows each passenger a live arrival time for the driver. A naive version waits for the next GPS update and then jumps the car icon to the new point, so the map looks jerky. A better version works like the cerebellum: it predicts where the car should be now from its last speed and heading, moves the icon smoothly along that prediction, and corrects the error when the real GPS point arrives. The same "predict, compare, correct" loop is used in Kalman filters and in robot control. The lesson from biology is that good control does not wait for feedback; it predicts and then fixes the error.

**Brain → AI bridge:** The brainstem is the closest thing the brain has to an operating system kernel: it runs always-on background tasks and keeps the hardware alive. The cerebellum's predict-and-correct learning is close to **supervised learning** from an error signal (Chapter 3, section 3.1, and Chapter 4, section 4.6 on backpropagation). The cerebrum's layered processing is what deep learning copies (Chapter 4).

> **In one line:** The cerebrum decides, the cerebellum makes movements smooth and accurate, and the brainstem keeps you alive.

## 13.4 The four lobes

Each hemisphere of the cerebrum is divided into four **lobes**, named after the skull bones that cover them. Deep grooves in the cortex mark the borders. The two most important grooves are the **central sulcus**, which runs from the top of the head down towards the ears, and the **lateral sulcus**, a deep side groove that separates the temporal lobe below from the frontal and parietal lobes above.

```text
 LEFT HEMISPHERE, SIDE VIEW (face to the left)

                 central sulcus
                       |
           .-----------+-----------.
         .'            |            '.
        /   FRONTAL    |   PARIETAL   \
       |    planning,  |   touch,      |
       |    decisions, |   body map,    \
       |    movement,  |   space,        |
       |    speech     |   numbers       |
       |  (Broca)      |       .---------'
        \     .--------+------'  OCCIPITAL
         '---'  lateral sulcus     vision
             |  TEMPORAL           (at the back)
             |  hearing, language
             |  meaning (Wernicke),
             '-. memory, faces
                '------------------------
```

| Lobe | Where | Main jobs | Damage can cause |
|---|---|---|---|
| Frontal | Front, behind the forehead | Planning, decisions, self-control, working memory, voluntary movement (motor cortex), speech production (Broca's area, usually left) | Poor judgement, personality change, weakness on the other side of the body, halting speech |
| Parietal | Top and back, behind the central sulcus | Touch and body position (somatosensory cortex), spatial awareness, attention to space, numbers | Numbness, getting lost, ignoring one side of space (neglect) |
| Temporal | Sides, above the ears | Hearing, understanding language (Wernicke's area, usually left), recognising faces and objects, memory | Trouble understanding speech, failure to recognise faces, memory loss |
| Occipital | Back of the head | Vision: edges, colour, motion, shapes | Blind areas in the field of view, even with healthy eyes |

The frontal lobe is the largest. Its front part, the **prefrontal cortex**, is where the brain holds goals, plans the next steps and stops unwanted actions. It is one of the last parts of the brain to mature and keeps changing into a person's twenties, which is one reason teenagers tend to take more risks. Just in front of the central sulcus is the **motor cortex**, a strip that sends commands to the muscles. Just behind it, in the parietal lobe, is the **somatosensory cortex**, a strip that receives touch from the body. In both strips the body is laid out as a map, with large areas for the hands, lips and tongue and small areas for the back. This distorted map is often drawn as a little person with huge hands and lips, called the **homunculus**.

Both strips are **crossed**: the left hemisphere moves and feels the right side of the body, and the right hemisphere handles the left side. This is why a stroke in the left hemisphere can paralyse the right arm. The fibres cross over in the brainstem.

> **From the past:** On 13 September 1848, **Phineas Gage**, a 25-year-old foreman building the Rutland and Burlington Railroad near Cavendish, Vermont, was packing blasting powder into a rock with an iron rod about 1.1 metres long. A spark set off the powder, and the rod shot up through his left cheek, behind his left eye and out of the top of his head. It destroyed much of his left frontal lobe. He survived, could talk soon after, and was treated by a local doctor, **John Martyn Harlow**. Harlow later reported that Gage's personality had changed: the reliable, well-liked foreman became impatient, rude and unable to stick to plans, so that friends said he was "no longer Gage". Later research found that Gage worked for years afterwards, including as a stagecoach driver in Chile, which suggests he recovered more than the famous story claims. The case was one of the first strong hints that the frontal lobes shape personality and self-control. The lesson for engineers: one dramatic case can start a field, but it can also be retold with growing exaggeration. Always go back to the original records.

> **From the past:** In April 1861 the French surgeon **Paul Broca** examined **Louis Victor Leborgne**, a patient at the Bicêtre hospital in Paris who had lost the ability to speak more than twenty years earlier. Leborgne seemed to understand what people said and could answer with gestures, but the only syllable he could say was "tan", so other patients and staff called him "Tan". He died on 17 April 1861. Broca examined his brain the next day and found damage in the lower back part of the left frontal lobe. He presented the case to the Anthropological Society of Paris and later collected more patients with similar damage and similar speech loss. The region is now called **Broca's area**. It was some of the first solid evidence that a specific mental ability depends on a specific place in the brain, an idea called **localisation**. The lesson: careful records of a single, well-described failure can reveal how a whole system is organised, much like a good bug report.

> **Common mistake:** Saying "Broca's area is the speech centre" or "the amygdala is the fear centre" as if one region did the whole job alone. Speech needs Broca's area, but also Wernicke's area, the motor cortex, the cerebellum, the thalamus and the fibre bundles that connect them. A region is better seen as a **hub** in a network: damage to it breaks the network badly, but it does not work in isolation. When you read "scientists find the brain region for X", read it as "a region that is reliably part of the network for X".

> **Real-world example:** An online store like **Daraz** wants to reduce regretted purchases and returns. Impulse buying is partly a contest between fast reward-seeking circuits and the prefrontal cortex, which weighs long-term goals and can stop an action. A store could design checkout so that the prefrontal side gets a fair chance: a clear total that includes delivery fees, a short summary page before payment and an easy "save for later" button. A store could also push the other way, with countdown timers and "only 2 left" banners that rush the decision. Knowing the brain does not tell you which design is ethical, but it tells you what each design is doing to the user.

**Brain → AI bridge:** The occipital lobe's step-by-step processing of vision inspired convolutional networks (Chapter 4, section 4.16, and Chapter 16). The prefrontal cortex's job of holding a goal and choosing the next step is the closest brain match for the **planner** in an AI agent (Chapter 8, section 8.8). The temporal lobe's link between words and meaning has a rough counterpart in **embeddings** (Chapter 5, section 5.5, and Chapter 7). These are analogies of function, not of mechanism.

> **In one line:** The frontal lobe plans and acts, the parietal lobe feels and locates, the temporal lobe hears, understands and remembers, and the occipital lobe sees.

## 13.5 The cortex and its folds

The **cerebral cortex** (from the Latin for "bark") is the outer sheet of the cerebrum. It is only about 2 to 4 mm thick, about the thickness of a coin or two. Yet it contains about 16 billion neurons, arranged in layers. Most of the human cortex is **neocortex** ("new cortex"), which has six layers. Chapter 16, section 16.1, explains what each layer does.

### Why it is folded

The cortex is a sheet, and the amount of computing it can do depends roughly on its area. A large sheet does not fit inside a small skull unless you crumple it. So the human cortex is deeply folded. A ridge between two folds is a **gyrus** (plural gyri), and a groove is a **sulcus** (plural sulci). Unfolded, the cortex of both hemispheres covers roughly 1,600 square centimetres, about the area of a square 40 cm on each side. Studies estimate that about two-thirds of it is hidden inside the grooves.

Folding also keeps wires short. Regions that work closely together can sit on opposite banks of the same groove, close to each other, instead of far apart on a smooth surface. Short wires mean faster signals and less energy, the same reason chip designers place units that talk often next to each other.

> **Difference:** **Gyrus vs sulcus.** A **gyrus** is a ridge of cortex that you can see on the outside of the brain. A **sulcus** is the groove between two ridges, where cortex folds inwards out of sight. A very deep sulcus is sometimes called a **fissure**. Many brain landmarks are named after them: the precentral gyrus holds the motor cortex, and the central sulcus separates the frontal and parietal lobes.

### Maths card: how much does folding help?

Imagine a brain with no folds: a smooth ball with the same volume as a real brain. How much cortex could cover its surface?

```text
Volume of a ball:   V = (4/3) · π · r³    so    r = (3V / (4π))^(1/3)
Surface of a ball:  A = 4 · π · r²

Folding gain:       G = A_cortex / A_smooth
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| V | Volume of the brain | about 1,200 cm³ |
| r | Radius of a smooth ball with that volume | about 6.6 cm |
| A_smooth | Surface area of that smooth ball | about 550 cm² |
| A_cortex | Real area of the unfolded cortex | about 1,600 cm² |
| G | How many times more surface the folds give | about 3 |

Worked example: r = (3 × 1,200 ÷ (4 × 3.1416))^(1/3) = (286.5)^(1/3) ≈ 6.6 cm. Then A = 4 × 3.1416 × 6.6² ≈ 546 cm². The real cortex is about 1,600 cm², so folding gives about 1,600 ÷ 546 ≈ 2.9 times more surface. If only the outer surface showed, about 66% of the cortex would be hidden, which matches the "about two-thirds" from anatomy studies.

```python
import math

CORTEX_AREA_CM2 = 1600     # unfolded cortex, both hemispheres (approximate)
BRAIN_VOLUME_CM3 = 1200    # adult brain volume (approximate)

# Radius and surface of a smooth ball with the same volume: V = 4/3 * pi * r^3
r = (3 * BRAIN_VOLUME_CM3 / (4 * math.pi)) ** (1 / 3)
smooth_area = 4 * math.pi * r ** 2

print(f"Radius of a smooth ball: {r:.1f} cm")
print(f"Area of a smooth ball:   {smooth_area:.0f} cm^2")
print(f"Real cortex area:        {CORTEX_AREA_CM2} cm^2")
print(f"Folding gives about {CORTEX_AREA_CM2 / smooth_area:.1f}x more surface")
print(f"Share hidden if only the ball's surface showed: "
      f"{1 - smooth_area / CORTEX_AREA_CM2:.0%}")
```

```text
Radius of a smooth ball: 6.6 cm
Area of a smooth ball:   546 cm^2
Real cortex area:        1600 cm^2
Folding gives about 2.9x more surface
Share hidden if only the ball's surface showed: 66%
```

This is a simplification. A real brain is not a ball, and the cortex is a layer with thickness, not a painted surface. But the order of magnitude is right: folding roughly triples the space for cortex.

### Grey matter and white matter

If you cut a brain in half, you see two colours. **Grey matter** is where the cell bodies of neurons and most of their connections sit. The cortex is grey matter, and so are the deep clusters described in section 13.6. **White matter** is made of long nerve fibres, called **axons**, that carry signals from one region to another. Most of these fibres are wrapped in **myelin**, a fatty insulating layer made by glial cells, and the fat gives white matter its pale colour. Myelin makes signals travel much faster, as Chapter 14 explains.

White matter makes up a large share of the cerebrum's volume. The biggest white matter structure is the **corpus callosum**, a thick band of about 200 million fibres that connects the left and right hemispheres.

```text
 A SLICE THROUGH ONE HEMISPHERE (simplified)

   outside of the head
   ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
   | grey matter: cortex, 2-4 mm thick    |  <- cell bodies, local wiring
   |--------------------------------------|
   |                                      |
   |  white matter: long myelinated       |  <- "cables" between regions
   |  fibres running between regions      |
   |                                      |
   |   [deep grey clusters: thalamus,     |  <- section 13.6
   |    basal ganglia]                    |
   |--------------------------------------|
   | corpus callosum: link to other half  |
```

> **Difference:** **Grey matter vs white matter.** **Grey matter** is where computation happens: cell bodies, the branches that receive inputs, and the junctions between neurons. **White matter** is the long-distance wiring: bundles of insulated fibres that carry results between regions. In a data centre, grey matter is the servers and white matter is the network cabling. Both matter: many brain disorders, such as multiple sclerosis, damage the white matter while the grey matter is still healthy, and the result is like a data centre whose servers work but whose network keeps dropping packets.

> **Real-world example:** A **hospital** stroke unit teaches staff and the public a quick check often remembered as FAST: Face drooping, Arm weakness, Speech difficulty, Time to call emergency services. Each sign points to a part of the brain. Weakness of the right arm and face with trouble speaking suggests a blocked artery feeding the left frontal and temporal lobes. A hospital system could use this knowledge in triage software: the nurse records which signs are present, the system suggests which region and artery are likely affected, and it alerts the scanning team at once, because every minute of blocked blood flow kills brain cells. The software only supports the doctor, who confirms with a scan.

**Brain → AI bridge:** The cortex as a sheet of repeating units, where more area means more capacity, is close to the idea of making a model wider or deeper to add capacity (Chapter 4, section 4.4, and scaling laws in Chapter 5, section 5.12). Grey matter is like the compute in a model; white matter is like the communication between devices when a model is split across many GPUs. Chapter 16 shows why keeping wires short is one of the reasons the brain is so efficient.

> **In one line:** The cortex is a thin sheet of grey matter, folded to triple its area inside the skull, and wired together by white matter cables.

## 13.6 Deep structures

Below the cortex, buried in the middle of the brain, are clusters of grey matter that every part of the cortex depends on. They are small, but damage to any of them changes a person's life. Here they are in a cut through the middle of the brain, front to the left.

```text
 CUT THROUGH THE MIDDLE OF THE BRAIN (simplified, front to the left)

   +---------------------------------------------------------+
   |                   CORTEX (outer sheet)                  |
   |                                                         |
   |   ====== CORPUS CALLOSUM (bridge to the other half) ==  |
   |                                                         |
   |   [BASAL GANGLIA]       [THALAMUS]                      |
   |   choose actions,       relay station for               |
   |   form habits           senses -> cortex                |
   |                             |                           |
   |                       [HYPOTHALAMUS]                    |
   |                       hunger, thirst,                   |
   |                       temperature, hormones             |
   |                                                         |
   |   (inside each temporal lobe, one on each side:)        |
   |   [AMYGDALA] --> [HIPPOCAMPUS]                          |
   |   emotional       new memories                          |
   |   importance      of events and places                  |
   |                                          [CEREBELLUM]   |
   +--------------------------+------------------------------+
                              | BRAINSTEM
                              | (midbrain, pons, medulla)
                              |
                         SPINAL CORD
```

### Hippocampus: the writer of new memories

The **hippocampus** (Greek for "seahorse", because of its curved shape) sits inside each temporal lobe. It is needed to form new memories of events and facts: what you had for breakfast, where you parked, the name of a new colleague. It binds the pieces of an experience (sights, sounds, place, time) into one memory, and over weeks to years it helps copy that memory into the cortex for long-term storage. People with damage to both hippocampi can still remember their childhood and still learn new motor skills, but they cannot form new memories of events. The most famous such patient, Henry Molaison, is the subject of Chapter 15.

The hippocampus also holds a map of space. Some of its neurons, called **place cells**, fire only when an animal is in one particular spot. John O'Keefe discovered them in rats, and he shared the 2014 Nobel Prize in Physiology or Medicine with May-Britt Moser and Edvard Moser, who found related "grid cells" next door.

### Amygdala: the importance detector

The **amygdala** (Greek for "almond") is a small cluster in front of each hippocampus. It judges how emotionally important something is, especially whether it is a threat, and it helps you learn quickly which things are dangerous. It also makes emotional events easier to remember, which is why you remember where you were when you heard shocking news. It is linked to fear, but also to reward and social signals, so calling it the "fear centre" is too narrow.

**Theory, not fact:** one leading theory says that the amygdala gets a fast, rough copy of sensory input straight from the thalamus, so it can raise an alarm before the cortex has fully recognised the object, for example a jump at a stick that looks like a snake. The evidence is strong in rats. How much this fast route matters in humans is still debated.

### Thalamus: the relay station

The **thalamus** is a pair of egg-shaped clusters at the very centre of the brain. Almost all sensory signals, from the eyes, ears, skin and tongue, pass through it on their way to the cortex. The one exception is smell, which goes more directly to the cortex. The thalamus does more than forward traffic. It is in constant two-way loops with the cortex, it helps decide which signals get through when you focus your attention, and it plays a central role in sleep and wakefulness. In the data centre, it is the load balancer, which also reads the traffic and decides what to drop.

### Hypothalamus: the thermostat

The **hypothalamus** sits just below the thalamus ("hypo" means "under"). It is about the size of an almond, yet it keeps the body's internal state stable: temperature, hunger, thirst, the daily sleep-wake rhythm, and stress and growth. It does much of this by controlling the **pituitary gland** just below it, which releases hormones into the blood. Keeping a system stable around a set point is called **homeostasis**.

### Basal ganglia: the action selector

The **basal ganglia** are a group of clusters deep in each hemisphere. Their main parts are the **striatum**, the **globus pallidus**, the **subthalamic nucleus** and the **substantia nigra**. They form loops with the cortex and help choose which action to perform and which to hold back, among the many that are possible at any moment. They also turn repeated actions into habits, like the route you drive to work without thinking. Neurons in the substantia nigra release **dopamine**, a chemical messenger that is closely tied to reward and learning (Chapter 15). In **Parkinson's disease**, many of these dopamine neurons die, and people struggle to start movements, move slowly and shake.

| Structure | Rough location | Main job | Data centre picture |
|---|---|---|---|
| Hippocampus | Inside each temporal lobe | Forms new memories of events and places | Write service that logs new events and later copies them to storage |
| Amygdala | In front of each hippocampus | Flags emotional importance and threats | Alerting rule that pages the on-call engineer |
| Thalamus | Centre of the brain | Relays senses to the cortex, gates attention | Load balancer and traffic filter |
| Hypothalamus | Below the thalamus | Temperature, hunger, thirst, hormones, daily rhythm | Thermostat and autoscaler |
| Basal ganglia | Deep in each hemisphere | Selects actions, forms habits | Scheduler that picks the next job to run |

> **Difference:** **Thalamus vs hypothalamus.** The names differ by one prefix, and the jobs are very different. The **thalamus** faces outwards: it carries information from the senses to the cortex and controls how much of it gets through. The **hypothalamus** faces inwards: it watches the state of the body, such as temperature and blood sugar, and keeps it stable through hormones and the nervous system. One is about the world, the other about the body.

> **Difference:** **Hippocampus vs amygdala.** Both sit in the temporal lobe, next to each other, and they work together. The **hippocampus** records *what happened, where and when*. The **amygdala** records *how much it mattered*, especially whether it was dangerous or rewarding. A memory of a near accident has both: the hippocampus holds the street and the time, and the amygdala makes it vivid and makes your heart race when you pass the same corner.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could protect users from fraud with a two-speed design that resembles the amygdala and the prefrontal cortex. A fast, simple check runs on every transaction in milliseconds: a new device, a large amount and a new recipient at 3 a.m. raise an alarm and pause the payment. A slower, more careful review then looks at the full history, perhaps with a machine learning model and a human analyst, and either releases the payment or blocks it. The fast path accepts some false alarms to catch danger early. The slow path corrects those mistakes. The brain uses the same trade-off between speed and accuracy.

> **Looking ahead:** Deep brain stimulation (DBS) treats Parkinson's disease by sending electrical pulses through wires placed in the basal ganglia, usually in the subthalamic nucleus or the globus pallidus. For decades the stimulation ran at a fixed setting. In February 2025 the US FDA approved Medtronic's **BrainSense Adaptive** system, which reads the brain's own electrical activity and adjusts the stimulation in real time: a closed control loop inside the head. Expect more devices that sense and respond rather than just stimulate, and more software and machine learning jobs in medical devices. If this interests you, learn signal processing (section 13.9 has a start) and the basics of control loops.

**Brain → AI bridge:** The hippocampus writing new memories that the cortex later absorbs is the brain's version of keeping fresh facts in an external store and looking them up, which is what **RAG** does (Chapter 7), and of agent long-term memory (Chapter 8, section 8.7). The basal ganglia choosing actions from reward signals is the brain's version of a **reinforcement learning policy** (Chapter 11, section 11.16). The amygdala's quick alarm is like an **anomaly detector** (Chapter 11, section 11.6). The thalamus deciding which inputs reach the cortex is loosely like **attention** (Chapter 5, section 5.7), although the mechanism is very different.

> **In one line:** Deep in the brain, the thalamus relays the senses, the hypothalamus keeps the body stable, the hippocampus writes new memories, the amygdala marks what matters and the basal ganglia choose what to do.

## 13.7 Left and right: what is true and what is myth

The two hemispheres look almost identical, and they are joined by the corpus callosum. Some functions are shared equally. Others lean to one side, which is called **lateralisation**. Popular culture has turned this into a story about "left-brained" logical people and "right-brained" creative people. The real picture is more interesting and less tidy.

### What is true

- **Crossed control.** Each hemisphere moves and feels the opposite side of the body. Each one also sees the opposite half of the visual field: everything to the left of the point you are looking at goes first to the right hemisphere, from both eyes.
- **Language leans left.** In most right-handed people, well over 90% in most studies, the main language areas (Broca's and Wernicke's areas) are in the left hemisphere. Most left-handed people are also left-dominant for language, but a larger minority of them have language on the right or on both sides.
- **Some skills lean right.** The right hemisphere plays a larger role in attention to space, in recognising faces and in reading the emotional tone of speech. Damage to the right parietal lobe often causes **neglect**: the person ignores the left side of space and may eat only the food on the right half of the plate.
- **The halves cooperate all the time.** The corpus callosum carries a constant stream of signals between them. Almost every real task, including maths and art, uses both.

### What is myth

There is no good evidence that individual people are "left-brained" or "right-brained" as a personality type. In 2013 Jared Nielsen, Jeffrey Anderson and colleagues at the University of Utah analysed resting brain scans of 1,011 people aged 7 to 29. They found that some connections are lateralised, but people did not have a stronger left-side or right-side network overall. Creativity, logic and personality are not divided between the halves the way online quizzes claim.

> **Difference:** **Lateralisation vs "left-brained people".** **Lateralisation** is a real, measurable fact about specific functions: in most people, language production depends more on the left hemisphere and spatial attention more on the right. **"Left-brained" or "right-brained" people** is a claim about whole personalities: that some people mainly use one side and that this makes them logical or creative. The first is supported by lesion studies and imaging. The second is not supported by the large studies that tested it.

> **Common mistake:** Using a "left brain or right brain" test to choose a career, sort students into learning styles or design a training course. These tests measure preferences that people report about themselves, not which hemisphere is doing the work. The fix is to design for the task: show a diagram when the content is spatial, give step-by-step text when it is procedural, and let every learner use both.

### Split-brain studies

> **The problem it solved:** Some people with severe epilepsy have seizures that start in one hemisphere and spread through the corpus callosum to the other, causing violent attacks that drugs could not control. Surgeons had tried cutting the corpus callosum in the 1940s, with mixed results. In the early 1960s, Philip Vogel and Joseph Bogen in Los Angeles revived the operation, now called a **corpus callosotomy**, and cut the connecting fibres completely in a few such patients. It stopped the spread and greatly reduced the seizures. Afterwards the patients seemed surprisingly normal in daily life. This raised a question that only careful experiments could answer: what happens to a mind when the two halves of the brain can no longer talk to each other?

> **From the past:** In the early 1960s **Roger Sperry**, a professor at Caltech, and his graduate student **Michael Gazzaniga** began testing these patients. They flashed a word or picture for a fraction of a second to one side of the visual field, so that only one hemisphere saw it. Their first report, in 1962 with Joseph Bogen, described a patient known as W.J. When an object was shown to his left hemisphere, he could name it. When it was shown to his right hemisphere, he said he had seen nothing, yet his left hand, controlled by the right hemisphere, could pick out the right object from a group by touch. Each half seemed to know things the other did not. In 1981 Sperry shared the Nobel Prize in Physiology or Medicine for discoveries about the specialised functions of the hemispheres. He shared it with David Hubel and Torsten Wiesel, whose work on vision you will meet in Chapter 16. The lesson: when you cut the link between two parts of a system, you learn exactly what each part can do on its own.

The core logic of the experiment fits in a few lines of Python. This is a toy model of the wiring, not a simulation of neurons:

```python
# A toy model of the split-brain experiments. Not a real simulation of neurons.
# Each hemisphere sees the OPPOSITE half of the visual field.
# In most people only the left hemisphere controls speech.
# The left hand is controlled by the right hemisphere.

def show(word: str, field: str, callosum_intact: bool) -> tuple[str, str]:
    seen_by = "right" if field == "left" else "left"   # crossed wiring
    knows = {seen_by}
    if callosum_intact:
        knows = {"left", "right"}                      # the halves share it
    says = word if "left" in knows else "nothing"
    hand = word if "right" in knows else "random"
    return says, hand

print("callosum | word shown in | says aloud | left hand picks")
for intact in (True, False):
    for field in ("right", "left"):
        says, hand = show("key", field, intact)
        state = "intact" if intact else "cut"
        print(f"{state:8} | {field:5} field   | {says:10} | {hand}")
```

```text
callosum | word shown in | says aloud | left hand picks
intact   | right field   | key        | key
intact   | left  field   | key        | key
cut      | right field   | key        | random
cut      | left  field   | nothing    | key
```

The last row is the famous result: the person says "I saw nothing" while the left hand picks up the key. Gazzaniga later found something even stranger. When the right hemisphere made the hand do something, the speaking left hemisphere often invented a confident reason for it, without knowing the real cause. He called this left-hemisphere system the **interpreter**.

**Theory, not fact:** whether a split-brain patient has one mind or two, and what that says about consciousness, is still debated. Some researchers argue that the two halves form two separate streams of awareness. Others argue that the person remains one unified self with divided access to information. Science has not settled this.

**Brain → AI bridge:** Specialised halves that share results over a link resemble **mixture-of-experts** models, where a router sends each token to a few specialised sub-networks (Chapter 5, section 5.15). The interpreter that makes up confident reasons is a sobering parallel to LLMs that produce fluent explanations for answers they did not reach that way (Chapter 5, section 5.14 on hallucination). The corpus callosum's bandwidth limit is like the link between GPUs when a model is split across them (Chapter 4, section 4.20).

> **In one line:** Some functions lean to one hemisphere, such as language to the left, but people are not "left-brained" or "right-brained", and the two halves work together on almost everything.

## 13.8 Brain networks

The tour so far has been about places. Modern neuroscience thinks more and more about **networks**: sets of regions, often far apart, that work together and whose activity rises and falls together. You can find these networks even when a person lies in a scanner doing nothing. In 1995 Bharat Biswal and colleagues noticed that slow fluctuations in the fMRI signal of the left and right motor cortex were correlated while people rested. Since then, scientists have mapped about a dozen large networks this way. Three of them matter most for this book.

### The default mode network

In 2001 **Marcus Raichle** and colleagues at Washington University in St. Louis published "A default mode of brain function". They had noticed that a set of regions was consistently *more* active when people rested than when they did a focused task, and that these regions quieted down as soon as a demanding task began. This set became known as the **default mode network** (DMN). Its main hubs are in the middle of the brain: the medial prefrontal cortex at the front, the posterior cingulate cortex and precuneus at the back, and parts of the parietal and temporal lobes.

The DMN is active when your mind wanders, when you remember your own past, imagine the future, or think about what other people believe. **Theory, not fact:** one leading theory is that the DMN builds and updates a model of yourself and your social world. Its exact role is still being worked out.

### The central executive network

The **central executive network**, also called the frontoparietal control network, links the dorsolateral prefrontal cortex (the upper side of the frontal lobe) with the posterior parietal cortex. It is active when you hold information in mind and work on it: doing mental arithmetic, following a set of instructions, debugging code. When it is busy, the DMN usually quiets down.

### The salience network

In 2007 William Seeley, Vinod Menon, Michael Greicius and colleagues at Stanford and UCSF separated a **salience network** from the executive network. Its hubs are the anterior insula (a region folded deep inside the lateral sulcus) and the dorsal anterior cingulate cortex (in the middle of the frontal lobe). It responds to things that stand out and matter right now: a sudden noise, pain, a strong emotion, an error you just made.

**Theory, not fact:** one leading theory, the "triple network model" proposed by Vinod Menon, is that the salience network acts as a switch: when something important happens, it turns down the default mode network and turns up the central executive network. The model is popular and has evidence behind it, but the details are still debated.

```text
 THREE LARGE NETWORKS (simplified)

   [ DEFAULT MODE ]  mind-wandering, memories, self, other people
          ^   |
   switch |   | quiets when a hard task starts
          |   v
   [ SALIENCE ]  "something important just happened!"
          |   ^
          v   |
   [ CENTRAL EXECUTIVE ]  focus, working memory, solving the task
```

> **Difference:** **Structural vs functional connectivity.** **Structural connectivity** is the physical wiring: which regions are linked by white matter fibres. It is measured with special MRI scans that trace fibre bundles. **Functional connectivity** is statistical: which regions' activity rises and falls together over time, measured as a correlation between their signals. Two regions can be functionally connected through a third region without a direct cable between them. In a software system, structural connectivity is the network diagram and functional connectivity is the pattern you see when you correlate the metrics of different services.

> **Common mistake:** Thinking that the default mode network means "the brain doing nothing". The DMN is busy: it is doing internal work such as remembering, planning and imagining, and the brain's total energy use at rest is only slightly lower than during a task. The name only means that this is the network the brain "defaults" to when it is not focused on the outside world.

### Maths card: finding networks with correlation

Functional connectivity is usually measured with the **Pearson correlation coefficient** between two regions' signals over time.

```text
            Σ (xᵢ − x̄) · (yᵢ − ȳ)
   r = ─────────────────────────────────
        √( Σ (xᵢ − x̄)² ) · √( Σ (yᵢ − ȳ)² )
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| xᵢ, yᵢ | Signal of region x and region y at time point i | fMRI values, one every 1 to 2 s |
| x̄, ȳ | Average of each signal over the whole scan | any number |
| Σ | Add up over all time points | hundreds of points |
| r | How strongly the two signals move together | from −1 to +1; above 0.5 is strong |

Worked example: take three time points, x = (1, 2, 3) and y = (2, 4, 7). The averages are x̄ = 2 and ȳ ≈ 4.33. The differences from the average are (−1, 0, 1) for x and (−2.33, −0.33, 2.67) for y. The top sum is (−1)(−2.33) + 0 + (1)(2.67) = 5.0. The bottom is √2 × √12.67 ≈ 1.414 × 3.559 ≈ 5.03. So r ≈ 5.0 ÷ 5.03 ≈ 0.99: the two signals rise together almost perfectly.

The program below makes fake signals for six regions. Three follow a hidden "default mode" signal, two follow an "executive" signal that tends to go down when the default mode goes up, and one region follows neither. It then computes every pairwise correlation and groups regions whose correlation is above 0.5.

```python
import numpy as np

rng = np.random.default_rng(7)
T = 600                                  # 600 time points (e.g. 20 min of fMRI)

# Two hidden "network" signals. The executive network tends to rise
# when the default mode network falls, so we make them anti-correlated.
dmn = rng.standard_normal(T)
executive = -0.6 * dmn + 0.8 * rng.standard_normal(T)

# Six regions. Each one follows one network plus its own noise.
regions = {
    "mPFC (DMN)":       dmn + 0.7 * rng.standard_normal(T),
    "PCC (DMN)":        dmn + 0.7 * rng.standard_normal(T),
    "angular (DMN)":    dmn + 0.7 * rng.standard_normal(T),
    "dlPFC (exec)":     executive + 0.7 * rng.standard_normal(T),
    "parietal (exec)":  executive + 0.7 * rng.standard_normal(T),
    "visual (none)":    rng.standard_normal(T),
}
names = list(regions)
data = np.array([regions[n] for n in names])
r = np.corrcoef(data)                    # Pearson correlation, region by region

print(" " * 16 + "".join(f"{n.split()[0]:>9}" for n in names))
for name, row in zip(names, r):
    print(f"{name:16}" + "".join(f"{v:9.2f}" for v in row))

# Group regions: link two regions if r > 0.5, then follow the links
groups, seen = [], set()
for i in range(len(names)):
    if i in seen:
        continue
    group, stack = [], [i]
    while stack:
        j = stack.pop()
        if j in seen:
            continue
        seen.add(j)
        group.append(names[j].split()[0])
        stack += [k for k in range(len(names)) if r[j, k] > 0.5 and k not in seen]
    groups.append(group)
print("Networks found:", groups)
```

```text
                     mPFC      PCC  angular    dlPFC parietal   visual
mPFC (DMN)           1.00     0.64     0.64    -0.40    -0.41     0.04
PCC (DMN)            0.64     1.00     0.63    -0.36    -0.39    -0.02
angular (DMN)        0.64     0.63     1.00    -0.40    -0.37    -0.03
dlPFC (exec)        -0.40    -0.36    -0.40     1.00     0.68    -0.04
parietal (exec)     -0.41    -0.39    -0.37     0.68     1.00    -0.01
visual (none)        0.04    -0.02    -0.03    -0.04    -0.01     1.00
Networks found: [['mPFC', 'angular', 'PCC'], ['dlPFC', 'parietal'], ['visual']]
```

The program recovers the two networks from correlations alone, and it shows the negative correlation between them. Real studies use hundreds of regions and better clustering methods, such as the ones in Chapter 11, section 11.4, but the idea is the same.

> **Real-world example:** A **school or university LMS** that runs live online classes could use what we know about attention networks in its design. Focus on a demanding task cannot last for hours, and minds wander more as a long lecture goes on. A platform could suggest that teachers split a one-hour class into short segments, add a quick poll or question every ten to fifteen minutes to pull attention back to the task, and send a short summary afterwards for the parts students missed. This does not need brain scans. It applies a well-supported finding about attention to a real product, and the platform can check the effect with its own data, for example quiz scores after classes with and without polls.

> **Looking ahead:** Group-average network maps hide large differences between people. A growing line of research, often called **precision functional mapping**, scans the same person for many hours to build an individual network map. Expect these personal maps to be used more in planning brain surgery and in targeting brain stimulation treatments, and expect machine learning to be used to estimate them from shorter scans. The skills behind this are correlation, clustering and careful statistics on noisy time series, all of which you can practise with the code in this chapter and in Chapter 10.

**Brain → AI bridge:** Large networks that switch on for different kinds of work resemble **routing** in mixture-of-experts models (Chapter 5, section 5.15) and the orchestrator in a multi-agent system that hands a task to the right specialist (Chapter 8, section 8.9). The salience network's job, picking out what matters right now, is a loose counterpart of **attention** (Chapter 5, section 5.7). Finding networks by correlating signals is ordinary data science: correlation in Chapter 10, section 10.22, and clustering in Chapter 11, section 11.4.

> **In one line:** The brain is organised into large networks whose activity rises and falls together, including the default mode network for inner thought, the central executive network for focused work and the salience network that notices what matters.

## 13.9 How we know all this: lesions and electrical recordings

Everything in this chapter came from a small set of methods. Each method answers a different question and has its own blind spots. An engineer who knows the tools can tell a strong brain finding from a weak one, just as you can tell a load test from a single lucky request.

### Lesion studies: learning from damage

A **lesion** is an area of damaged tissue, caused by a stroke, an injury, a tumour or surgery. The **lesion method** asks: when this area is damaged, what ability is lost? Gage and Leborgne in section 13.4 are classic lesion cases, and so is Henry Molaison, who lost the ability to form new memories after surgery removed most of both hippocampi (Chapter 15).

The strongest form of lesion evidence is a **double dissociation**. In 1874 the German doctor **Carl Wernicke** described patients with damage further back, in the left temporal lobe, who spoke fluently but made little sense and could not understand others. Broca's patients had the opposite problem: they understood but could not speak fluently. Damage to area A harms skill 1 but not skill 2, and damage to area B harms skill 2 but not skill 1. That pattern shows the two skills depend on at least partly separate machinery.

> **Difference:** **Lesion evidence vs imaging evidence.** A lesion study shows that a region is **needed** for an ability: take it away, and the ability breaks. That is evidence about cause. An imaging study shows that a region is **active** while a person uses the ability. That is a correlation: the region might be needed, or it might just be following along. In software terms, a lesion is like turning off a service and seeing which feature fails, while imaging is like watching which services show high CPU while the feature runs. You need both. Today scientists can also make safe, temporary "virtual lesions" with **transcranial magnetic stimulation** (TMS), a magnetic pulse from a coil held over the head that briefly disrupts the cortex beneath it.

### EEG: the brain's electrical rhythms

> **The problem it solved:** By the late 1800s scientists knew that nerves carry electricity, and in 1875 the English doctor Richard Caton had recorded electrical currents from the exposed brains of animals. Nobody had recorded the electrical activity of a living human brain through the intact skull, because the signals are tiny and the instruments of the time were not sensitive enough. A method to do it would give doctors a safe window into the working brain, for example during sleep or a seizure, without surgery.

> **From the past:** **Hans Berger**, a psychiatrist at the University of Jena in Germany, spent years trying to measure the electrical activity of the human brain, partly because he hoped to find a physical basis for mental energy. In 1924 he recorded the first human **electroencephalogram** (EEG) from a patient with a gap in the skull, and he later recorded his own son Klaus through the intact scalp. He saw a regular wave at about ten cycles per second when the person rested with eyes closed, which he called the **alpha wave**, and faster, smaller **beta waves** when the eyes opened or the person concentrated. He waited five years, checking for errors, before he published in 1929. Many scientists doubted him until the British physiologists Edgar Adrian and Bryan Matthews confirmed the rhythm in 1934. EEG is now used in every hospital to diagnose epilepsy and sleep disorders. The lesson: a surprising result from a careful outsider deserves a test, not a dismissal, and the author's own checking before publication is what made it stand.

An **EEG** records voltage differences between small metal electrodes placed on the scalp. The voltages are tiny, tens of microvolts (millionths of a volt). Each electrode picks up the combined activity of millions of neurons in the cortex below it, mostly the slow currents at their connections rather than individual spikes. It cannot see one neuron, but it sees changes within milliseconds, so it is excellent for timing.

The signal is described by its **rhythms**, or frequency bands. Chapter 16, section 16.6, explains how these rhythms are generated.

| Band | Frequency | Often seen when |
|---|---|---|
| Delta | about 1 to 4 Hz | deep sleep |
| Theta | about 4 to 8 Hz | drowsiness, some memory tasks |
| Alpha | about 8 to 13 Hz | relaxed and awake with eyes closed |
| Beta | about 13 to 30 Hz | alert, active thinking, movement |
| Gamma | above about 30 Hz | focused processing, binding features together |

The exact borders differ a little between textbooks.

### Maths card: frequency and band power

A rhythm repeats. Its **frequency** is how many times it repeats each second, measured in hertz (Hz). To find which rhythms are inside a messy signal, you use the **Fourier transform**, which splits a signal into sine waves of different frequencies and tells you how strong each one is.

```text
Frequency:    f = 1 / T

Band power:   P_band = Σ |X(f)|²   for every f from f_low to f_high

where X(f) is the Fourier transform of the signal at frequency f
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| T | Time for one full cycle of the wave | 0.1 s for alpha |
| f | Cycles per second | 10 Hz for alpha |
| X(f) | Strength and phase of the sine wave at frequency f | from the FFT |
| \|X(f)\|² | Power at that frequency | larger means stronger rhythm |
| f_low, f_high | Edges of a band | 8 and 13 Hz for alpha |

Worked example: if one alpha wave takes 0.1 s from peak to peak, its frequency is f = 1 ÷ 0.1 = 10 Hz. With 4 s of signal, the FFT has one value every 1 ÷ 4 = 0.25 Hz, so the alpha band from 8 to 13 Hz covers 20 frequency values. You add the power of those 20 values to get the alpha band power.

The program below builds a fake EEG signal with a strong 10 Hz alpha rhythm (eyes closed) and one with a weak alpha rhythm (eyes open), adds noise, and measures the power in each band with NumPy's FFT. It draws the result as an ASCII bar chart.

```python
import numpy as np

FS = 256                                  # samples per second (256 Hz)
t = np.arange(0, 4, 1 / FS)               # 4 seconds of signal
rng = np.random.default_rng(1)

def fake_eeg(alpha_uv: float) -> np.ndarray:
    # A toy scalp signal in microvolts: a 10 Hz alpha rhythm,
    # a little 20 Hz beta, and random noise
    alpha = alpha_uv * np.sin(2 * np.pi * 10 * t)
    beta = 5 * np.sin(2 * np.pi * 20 * t)
    return alpha + beta + 8 * rng.standard_normal(t.size)

BANDS = {"delta": (1, 4), "theta": (4, 8), "alpha": (8, 13),
         "beta": (13, 30), "gamma": (30, 45)}

def band_power(signal: np.ndarray) -> dict:
    spectrum = np.abs(np.fft.rfft(signal)) ** 2       # power at each frequency
    freqs = np.fft.rfftfreq(signal.size, 1 / FS)
    return {b: spectrum[(freqs >= lo) & (freqs < hi)].sum()
            for b, (lo, hi) in BANDS.items()}

closed = band_power(fake_eeg(alpha_uv=30))   # eyes closed: strong alpha
opened = band_power(fake_eeg(alpha_uv=8))    # eyes open: alpha is blocked
top = max(closed.values())

for name in BANDS:
    bar_c = "#" * round(30 * closed[name] / top)
    bar_o = "#" * round(30 * opened[name] / top)
    print(f"{name:6} closed {bar_c}")
    print(f"{'':6} open   {bar_o}")

signal = fake_eeg(alpha_uv=30)
freqs = np.fft.rfftfreq(signal.size, 1 / FS)
peak = freqs[np.argmax(np.abs(np.fft.rfft(signal)))]
print(f"Strongest rhythm with eyes closed: {peak:.1f} Hz")
```

```text
delta  closed 
       open   
theta  closed 
       open   
alpha  closed ##############################
       open   ##
beta   closed #
       open   #
gamma  closed 
       open   #
Strongest rhythm with eyes closed: 10.0 Hz
```

Opening the eyes makes the alpha bar almost disappear. Berger saw the same effect on paper in the 1920s, and it is still the first thing students see in an EEG lab. Real EEG is far messier: eye blinks, muscle tension and mains electricity at 50 Hz add large unwanted signals that must be filtered out first.

### MEG: the brain's magnetic field

Every electrical current creates a magnetic field, so the brain's currents create a very weak one. **Magnetoencephalography** (MEG) measures it with very sensitive sensors around the head. The physicist **David Cohen** first measured it in 1968 at the University of Illinois, inside a magnetically shielded room. In 1972, at MIT, he recorded much clearer brain signals with a new sensor called a SQUID (superconducting quantum interference device), which must be cooled with liquid helium. The brain's field is about a hundred million times weaker than the Earth's magnetic field, which is why MEG needs a shielded room.

> **Difference:** **EEG vs MEG.** Both measure the same electrical activity of neurons with millisecond timing. **EEG** measures voltages on the scalp with cheap electrodes, and the skull blurs those voltages, so it is hard to tell exactly where they came from. **MEG** measures the magnetic fields, which pass through the skull almost undistorted, so it locates sources more precisely. But MEG needs a shielded room and costly sensors, while EEG fits in a cap you can wear at home. Hospitals have many EEG machines and few MEG systems.

Doctors can also record from inside the head. When a patient with epilepsy is being prepared for surgery, surgeons sometimes place electrodes directly on or in the brain for a week or two to find where the seizures start. With the patient's consent, researchers can record from single neurons during that time. Several famous discoveries came from such recordings, including one you will meet in Chapter 16, and the brain-computer interfaces of Chapter 17 use similar electrodes.

**Brain → AI bridge:** EEG analysis is signal processing plus machine learning: filtering, Fourier transforms and classifiers on the resulting features (Chapter 3), or neural networks that read the raw signal (Chapter 4). Lesion studies are the brain's version of **ablation studies** in deep learning, where you remove a layer or an attention head and measure what breaks. Double dissociation is how interpretability researchers argue that two parts of a model do different jobs.

> **In one line:** Lesions show which regions are needed, and EEG and MEG show what the brain does from millisecond to millisecond.

## 13.10 How we know all this: brain imaging and the statistics trap

### PET and fMRI

**PET** (positron emission tomography) was developed in the 1970s. A small amount of a radioactive tracer is injected into the blood, often a form of glucose. Active brain regions take up more of it, and detectors around the head locate where the radiation comes from. PET is still used to find tumours and to see where certain chemical messengers act, but it involves radiation and each image takes minutes.

> **The problem it solved:** PET needed radioactive tracers, so a person could only be scanned a few times, and each image was slow. MRI scanners, which use strong magnets and radio waves, were already in hospitals in the 1980s and made detailed pictures of brain *structure* safely. What was missing was a safe way to see brain *activity* with them. In 1990 **Seiji Ogawa** and colleagues at AT&T Bell Laboratories showed that MRI images of rat brains change with the amount of oxygen in the blood. Blood with oxygen and blood without it respond differently to a magnetic field, so the blood itself acts as a natural contrast agent. They called it **BOLD** contrast (blood-oxygen-level dependent). By 1992 several groups had used it to map activity in the human brain, and **functional MRI** (fMRI) was born.

When a region becomes more active, nearby blood vessels widen and send it more oxygen-rich blood than it actually uses. The fMRI scanner detects this change in oxygen. So fMRI does not measure neurons directly. It measures a slow plumbing response to them. The response starts a second or two after the neurons fire, peaks after about five seconds and takes more than ten seconds to settle. The image is split into small cubes called **voxels** (volume pixels), usually 2 to 3 mm on each side in research scanners, and each voxel holds hundreds of thousands of neurons.

The program below draws a common textbook shape for this blood response, the **haemodynamic response function**, as an ASCII chart. It uses two gamma curves from SciPy: one for the rise and peak, and a smaller, later one for the dip below zero.

```python
import numpy as np
from scipy.stats import gamma

# A common textbook shape for the blood response measured by fMRI:
# a gamma curve peaking near 5 s minus a small, later undershoot
t = np.arange(0, 25, 1.0)                       # seconds after a 1 s burst
hrf = gamma.pdf(t, 6) - gamma.pdf(t, 16) / 6
hrf = hrf / hrf.max()                           # scale the peak to 1.0

print(f"Neurons fire at t = 0 s; blood signal peaks at t = {t[hrf.argmax()]:.0f} s")
for sec in range(0, 25, 2):
    value = hrf[sec]
    bar = "#" * round(40 * value) if value > 0 else "-" * round(-40 * value)
    print(f"{sec:2d} s {value:+.2f} {bar}")
```

```text
Neurons fire at t = 0 s; blood signal peaks at t = 5 s
 0 s +0.00 
 2 s +0.21 ########
 4 s +0.89 ####################################
 6 s +0.91 #####################################
 8 s +0.51 #####################
10 s +0.18 #######
12 s +0.00 
14 s -0.07 ---
16 s -0.09 ----
18 s -0.07 ---
20 s -0.05 --
22 s -0.03 -
24 s -0.01 -
```

A thought that takes half a second shows up in fMRI as a blur lasting fifteen seconds. That is why fMRI is good at *where* and poor at *when*, the exact opposite of EEG.

> **Difference:** **EEG vs fMRI.** **EEG** measures electrical activity directly, with timing to the millisecond, but it cannot tell precisely where the activity came from. **fMRI** measures the blood response, which is slow and indirect, but it locates activity to within a few millimetres anywhere in the brain, including deep structures. EEG is cheap and portable; fMRI needs a large, expensive magnet and the person must lie still. Researchers sometimes record both at once to get good timing and good location together.

| Method | Measures | Where (spatial detail) | When (time detail) | Invasive? |
|---|---|---|---|---|
| Lesion study | Loss of ability after damage | depends on the damage | not applicable | no (damage is natural or surgical) |
| EEG | Electrical activity at the scalp | poor, centimetres | excellent, milliseconds | no |
| MEG | Magnetic fields of that activity | better than EEG | excellent, milliseconds | no |
| PET | Uptake of a radioactive tracer | good, millimetres | poor, minutes | small radiation dose |
| fMRI | Blood oxygen changes (BOLD) | very good, millimetres | fair, seconds | no |
| Electrodes in the brain | Single neurons or small groups | best, single cells | excellent | yes, surgery |

```text
 TIMELINE: HOW WE LEARNED TO LOOK AT THE BRAIN

 1848  Phineas Gage: frontal damage changes personality
   |
 1861  Broca and "Tan": speech production in the left frontal lobe
   |
 1874  Wernicke: understanding language in the left temporal lobe
   |
 1924  Hans Berger records the first human EEG (published 1929)
   |
 1962  First split-brain report (Gazzaniga, Bogen and Sperry)
   |
 1968  David Cohen measures the brain's magnetic field (MEG)
   |
 1970s PET scanning is developed
   |
 1990  Ogawa describes BOLD contrast; human fMRI follows by 1992
   |
 2001  Raichle and colleagues name the default mode
   |
 2009  The "dead salmon" poster warns about imaging statistics
   |
 2024  Full fruit fly connectome; first human images at 11.7 tesla
```

### The statistics trap

An fMRI study compares a brain during a task with the same brain at rest and asks, for each voxel, "is the signal higher during the task?". A typical scan has about 130,000 voxels, so the study runs about 130,000 statistical tests at once. That creates a trap.

> **From the past:** In June 2009, at the Human Brain Mapping conference in San Francisco, **Craig Bennett**, Abigail Baird, Michael Miller and George Wolford presented a poster about a dead Atlantic salmon. Bennett had bought the fish at a market and put it in an fMRI scanner. The salmon was "shown" photos of people in social situations and "asked" what emotion each person felt, the same task used in human studies. Analysed with uncorrected statistics, a common shortcut at the time, a small cluster of voxels in the dead fish's brain appeared "active". With a proper correction for multiple comparisons, the activity vanished. The poster was a joke with a serious point: with enough tests, pure noise will always produce some "significant" results. It won an Ig Nobel Prize in 2012, and it pushed the field to correct its statistics. The lesson for anyone running many tests, on brains, models or business metrics: if you do not correct for the number of tests, you will find patterns in noise.

### Maths card: the multiple comparisons problem

If each test has a small chance α of a false alarm, and you run m tests on pure noise, false alarms add up quickly.

```text
Expected false alarms:          E = m · α
Chance of at least one alarm:   P = 1 − (1 − α)^m
Bonferroni threshold:           α_each = α / m
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| α | Chance that one test on pure noise looks "significant" | 0.05 or 0.001 |
| m | Number of tests you run | 130,000 voxels |
| E | How many false alarms to expect | m · α |
| P | Chance of at least one false alarm somewhere | close to 1 for large m |
| α_each | Stricter threshold for each test after Bonferroni correction | α divided by m |

Worked example: with m = 130,000 voxels and α = 0.001, you expect 130,000 × 0.001 = 130 voxels to "light up" in a dead fish. The chance of at least one false alarm is 1 − 0.999^130,000, which is so close to 1 that a computer prints 1.0. Bonferroni correction asks each voxel to pass α ÷ m = 0.001 ÷ 130,000 ≈ 7.7 × 10⁻⁹ instead. A gentler correction, the **false discovery rate** (FDR) method of Benjamini and Hochberg, controls the share of false alarms among the results you report.

The program below repeats the salmon experiment with pure random numbers: 130,000 voxels with no real signal at all.

```python
import numpy as np
from scipy import stats

rng = np.random.default_rng(2009)
VOXELS = 130_000        # a typical fMRI volume has about this many voxels
SCANS = 20              # 20 "task" scans and 20 "rest" scans per voxel
ALPHA = 0.001           # the uncorrected threshold many studies used

# Pure noise: there is NO real signal anywhere, like a dead fish
task = rng.standard_normal((VOXELS, SCANS))
rest = rng.standard_normal((VOXELS, SCANS))
_, p = stats.ttest_ind(task, rest, axis=1)        # one t-test per voxel

print(f"Expected false positives: {VOXELS * ALPHA:.0f}")
print(f"Uncorrected p < {ALPHA}:     {np.sum(p < ALPHA)} 'active' voxels")

# Bonferroni: divide alpha by the number of tests
print(f"Bonferroni p < {ALPHA / VOXELS:.1e}: {np.sum(p < ALPHA / VOXELS)} voxels")

# Benjamini-Hochberg false discovery rate (FDR) at q = 0.05
q = 0.05
p_sorted = np.sort(p)
limits = q * np.arange(1, VOXELS + 1) / VOXELS
passed = np.nonzero(p_sorted <= limits)[0]
n_fdr = passed[-1] + 1 if passed.size else 0
print(f"FDR q = {q}:            {n_fdr} voxels")
```

```text
Expected false positives: 130
Uncorrected p < 0.001:     139 'active' voxels
Bonferroni p < 7.7e-09: 0 voxels
FDR q = 0.05:            0 voxels
```

Without correction, 139 voxels of pure noise look "active", close to the 130 the formula predicts. With either correction, none survive. Chapter 10, section 10.20, explains p-values and hypothesis tests in full.

> **Common mistake:** Reading a coloured fMRI picture as "this part of the brain lights up when people feel love" and treating it as the whole story. The colours show voxels where a statistical test passed a threshold, compared with some baseline task, averaged over a group. Change the threshold, the baseline or the correction, and the picture changes. Every region is active all the time; the map shows only a *difference*. When you read an imaging claim, ask: compared with what, how many people, and was it corrected for multiple comparisons?

> **Real-world example:** A food delivery app like **foodpanda** runs an A/B test of a new checkout screen and tracks 20 metrics: orders, basket size, time to checkout, cancellations, ratings and so on. If the new screen does nothing at all and each metric is tested at α = 0.05, the chance that at least one metric shows a "significant" win is 1 − 0.95²⁰ ≈ 64%. A team that celebrates whichever metric went up is scanning a dead salmon. The fix is the same as in brain imaging: choose one main metric before the test starts, correct for the others with Bonferroni or FDR, and treat surprising secondary wins as ideas for the next test.

> **Common mistake:** Forgetting that model evaluation has the same trap. If you try 50 prompts or 50 hyperparameter settings on one small test set and report the best score, part of that score is luck. The fix is a held-out test set that you touch only once at the end (Chapter 3, section 3.7, and Chapter 9, section 9.8).

> **Looking ahead:** Brain imaging is getting sharper and more portable at the same time. In April 2024 the French research agency CEA released the first images of living human brains from **Iseult**, an MRI scanner with an 11.7 tesla magnet, showing detail of about 0.2 mm within each slice after a scan of a few minutes. At the other end, **OPM-MEG** uses small sensors called optically pumped magnetometers that need no liquid helium and can be worn in a helmet, so people can move during a scan. Expect more studies of the brain during natural behaviour, such as walking and talking, and much larger datasets. Those datasets will need the skills from Chapters 10 and 11: careful statistics, signal processing and machine learning at scale.

**Brain → AI bridge:** fMRI analysis is a huge exercise in statistics and the dead salmon is a lesson every AI engineer needs: correct for the number of comparisons and keep a held-out test set (Chapter 10, section 10.20, and Chapter 9, section 9.8). Reading activity patterns from voxels with a classifier, sometimes called brain decoding, is ordinary supervised learning (Chapter 3), and brain imaging data increasingly trains deep models (Chapter 4).

> **In one line:** PET and fMRI show where activity happens, slowly and indirectly, and their maps are only as trustworthy as the statistics behind them.

## 13.11 Putting it all together: one moment, traced through the brain

Let us follow one ordinary moment through the whole tour. Sana is waiting at a bus stop. Her phone buzzes with an SMS: "Your bank account is BLOCKED. Verify now at this link or lose your money." Within about two seconds she frowns, remembers that her bank never sends links, deletes the message and goes back to watching for her bus.

Here is what her brain does in that time, in the order the main steps happen. In reality many steps run in parallel, with loops going back and forth, so treat the list as a simplified route map.

1. **Brainstem and thalamus.** The buzz and the light from the screen enter through her ears and eyes. The brainstem nudges her alertness up. The thalamus relays the visual signal to the cortex and the sound signal to the hearing cortex.
2. **Occipital lobe.** The visual cortex at the back of her head finds edges, then strokes, then letter shapes. This layered processing is what Chapter 16 describes and what convolutional networks copy.
3. **Temporal lobe.** Regions along the lower left temporal lobe recognise written words, and language areas, including Wernicke's area, turn them into meaning: a threat about her money.
4. **Amygdala.** The words "BLOCKED" and "lose your money" are flagged as emotionally important. Her heart rate rises slightly as the hypothalamus and brainstem prepare her body for action.
5. **Salience network.** The anterior insula and anterior cingulate mark this message as something that matters right now. Her mind stops wandering about dinner (default mode network quiets) and she focuses (central executive network rises).
6. **Hippocampus and cortex.** She recalls a fact learned months ago: her bank said it would never send links by SMS. The hippocampus helps bring back the memory of when she read that warning; the general fact itself is stored across the cortex.
7. **Prefrontal cortex.** The front of her frontal lobe weighs the clues: urgent tone, unknown sender, a link, a memory that banks do not do this. It decides: scam.
8. **Basal ganglia.** Two actions compete: tap the link, or delete. The basal ganglia let "delete" through and hold "tap" back.
9. **Motor cortex and cerebellum.** The motor cortex on the left side sends the command to her right thumb, and the cerebellum makes the swipe smooth and accurate.

The same route can be written as a small program. Each step has the region, its job in this moment and the rough AI counterpart you will meet in this volume. The second run removes the hippocampus, like a lesion study, to show which step fails.

```python
# A teaching model: which brain parts take part when you read a scam SMS.
# Real brains work in parallel with many loops; this list is a simplification.

ROUTE = [
    # (region, its job in this moment, rough AI counterpart, chapter)
    ("thalamus",      "relay the image of the screen",   "input router", 5),
    ("occipital",     "find edges, shapes and letters",  "CNN layers", 4),
    ("temporal",      "turn letters into meaning",       "embeddings", 5),
    ("amygdala",      "flag 'account blocked!' as risk", "anomaly score", 11),
    ("hippocampus",   "recall: banks never send links",  "RAG lookup", 7),
    ("prefrontal",    "weigh the clues and decide",      "agent planner", 8),
    ("basal ganglia", "choose 'delete', stop 'tap'",     "RL policy", 11),
    ("cerebellum",    "make the thumb move smoothly",    "controller", 3),
]

def run(lesion: str | None = None) -> None:
    print(f"--- {'lesion: ' + lesion if lesion else 'healthy brain'} ---")
    for step, (region, job, ai, ch) in enumerate(ROUTE, 1):
        if region == lesion:
            print(f"{step}. {region:13} MISSING")
        elif region == "prefrontal" and lesion == "hippocampus":
            print(f"{step}. {region:13} {'decides with no memory: risky':31}"
                  f" -> {ai} (Ch {ch})")
        else:
            print(f"{step}. {region:13} {job:31} -> {ai} (Ch {ch})")

run()
run(lesion="hippocampus")
```

```text
--- healthy brain ---
1. thalamus      relay the image of the screen   -> input router (Ch 5)
2. occipital     find edges, shapes and letters  -> CNN layers (Ch 4)
3. temporal      turn letters into meaning       -> embeddings (Ch 5)
4. amygdala      flag 'account blocked!' as risk -> anomaly score (Ch 11)
5. hippocampus   recall: banks never send links  -> RAG lookup (Ch 7)
6. prefrontal    weigh the clues and decide      -> agent planner (Ch 8)
7. basal ganglia choose 'delete', stop 'tap'     -> RL policy (Ch 11)
8. cerebellum    make the thumb move smoothly    -> controller (Ch 3)
--- lesion: hippocampus ---
1. thalamus      relay the image of the screen   -> input router (Ch 5)
2. occipital     find edges, shapes and letters  -> CNN layers (Ch 4)
3. temporal      turn letters into meaning       -> embeddings (Ch 5)
4. amygdala      flag 'account blocked!' as risk -> anomaly score (Ch 11)
5. hippocampus   MISSING
6. prefrontal    decides with no memory: risky   -> agent planner (Ch 8)
7. basal ganglia choose 'delete', stop 'tap'     -> RL policy (Ch 11)
8. cerebellum    make the thumb move smoothly    -> controller (Ch 3)
```

This toy has a real limit: a person with hippocampal damage would usually still know the general fact that banks do not send links, because well-learned facts are stored in the cortex. What they would lose is the ability to learn *new* warnings, such as one read yesterday. That is exactly the difference between a model's trained weights and a RAG store that you can update today, which Chapter 15 explores.

> **Real-world example:** **ScamShield AI**, a Flutter app with a FastAPI backend that flags scam messages, could be designed to mirror Sana's route. A fast first check, like the amygdala, flags urgent words, unknown senders and links in milliseconds. A retrieval step, like the hippocampus, looks up the latest scam reports and the official policies of the user's bank, which change every week. An LLM step, like the prefrontal cortex, weighs all the clues and writes a short explanation in Urdu or English. The final action, delete or report, stays with the user. Each stage has a clear job, and you can test each one on its own, like a lesion study, by switching it off and measuring how accuracy changes.

> **Key idea:** Even a two-second decision uses many brain parts in a pipeline with feedback loops: sensing, recognising, judging importance, recalling, deciding, choosing an action and moving. Good AI systems are built the same way, from stages with clear jobs that you can test separately.

**Brain → AI bridge:** The route in this section is a sketch of an **AI agent** (Chapter 8): perception (Chapter 4 and Chapter 5), memory retrieval (Chapter 7), planning (Chapter 8, section 8.8), action selection (Chapter 11, section 11.16) and execution. Switching off one stage to see what breaks is an **ablation study**, the AI name for a lesion study.

> **In one line:** A single everyday decision travels from the senses through recognition, emotion, memory and planning to action, and an AI agent follows a similar route.

## 13.12 Brain → AI bridge

This table pairs each part of the tour with its rough AI counterpart. The third column is the most important: it says how close the match really is, so you can use the comparison honestly when you teach it.

| Brain idea | AI counterpart | How close the match really is | Chapter |
|---|---|---|---|
| 86 billion neurons | Units (neurons) in a neural network | Loose. A real neuron is far more complex than a weighted sum and an activation | 4, 14 |
| Synapses (connections) | Weights, parameters | Loose. Synapses change with timing and chemistry, not by backpropagation as far as we know | 4, 15 |
| 20 W power budget | GPU clusters using megawatts | A real and large gap, the main motivation for neuromorphic chips | 9, 16, 17 |
| Brainstem | Operating system kernel, health checks | Analogy of role only | none |
| Cerebellum: predict and correct movement | Supervised learning from an error signal; control loops | Fairly close in spirit: both learn from the difference between expected and actual | 3, 4 |
| Occipital lobe, layered vision | Convolutional neural networks | Close in structure: CNNs were inspired by it and match some measured responses | 4, 16 |
| Temporal lobe, word meaning | Embeddings | Loose analogy of function | 5, 7 |
| Prefrontal cortex, goals and plans | Agent planner, reasoning step | Loose. Agents plan with text; the prefrontal cortex is still poorly understood | 8 |
| Hippocampus, new memories | RAG store, agent long-term memory | Useful analogy: fast storage of new facts outside slow-learning weights | 7, 8, 15 |
| Amygdala, fast importance alarm | Anomaly detection, fast filters | Analogy of role only | 11 |
| Thalamus, relay and gating | Attention, input routing | Loose. Both select inputs, by very different mechanisms | 5, 16 |
| Basal ganglia and dopamine | Reinforcement learning policy and reward signal | Close: dopamine signals match reward prediction errors in RL | 11, 15 |
| Two hemispheres plus corpus callosum | Mixture of experts, model parallelism | Analogy of structure only | 5 |
| Default mode, executive, salience networks | Routing between experts or agents | Loose analogy | 5, 8 |
| Lesion studies, double dissociation | Ablation studies, interpretability | Close in method: remove a part and measure what breaks | 9 |
| Dead salmon, multiple comparisons | Overfitting to a test set, many A/B metrics | The same statistical trap | 3, 10 |

> **Note:** The rows marked "close" are the ones with real scientific support: CNNs and the visual cortex, and dopamine and reward prediction errors. Chapter 16 and Chapter 15 give the evidence. The other rows are teaching analogies. They help you remember, but they do not mean the brain works like the AI system.

> **Looking ahead:** A field often called **NeuroAI** is growing in both directions at once. Neuroscientists use deep networks as models of the brain and compare their inner activity with recordings from real neurons. AI researchers look to the brain for ideas about energy efficiency, continual learning and learning from few examples. Expect more joint work and more job titles at this boundary. The four chapters after this one give you the background: the neuron (Chapter 14), learning and memory (Chapter 15), how the brain computes (Chapter 16) and how all of it is being built into machines (Chapter 17).

> **In one line:** Each part of the brain has a rough AI counterpart, but only a few pairs are close matches, and an honest engineer says which ones.

## Brain tour cheat sheet

| Part | Where | Main job |
|---|---|---|
| Cerebrum | Large upper brain, two hemispheres | Thinking, senses, language, voluntary movement |
| Cerebellum | Back, under the cerebrum | Smooth, accurate, well-timed movement; about 80% of neurons |
| Brainstem | Between brain and spinal cord | Breathing, heart rate, sleep and waking |
| Frontal lobe | Front | Planning, decisions, self-control, movement, speech (Broca) |
| Parietal lobe | Top and back | Touch, body position, space, numbers |
| Temporal lobe | Sides | Hearing, language meaning (Wernicke), faces, memory |
| Occipital lobe | Back | Vision |
| Cortex | Outer sheet, 2 to 4 mm | About 16 billion neurons, folded to about 1,600 cm² |
| Grey matter | Cortex and deep clusters | Cell bodies and local computation |
| White matter | Under the cortex | Long insulated fibres between regions |
| Corpus callosum | Between the hemispheres | About 200 million fibres linking the halves |
| Hippocampus | Inside each temporal lobe | Forms new memories of events and places |
| Amygdala | In front of the hippocampus | Emotional importance, threat |
| Thalamus | Centre | Relays senses (except smell) to the cortex |
| Hypothalamus | Below the thalamus | Temperature, hunger, thirst, hormones |
| Basal ganglia | Deep in each hemisphere | Action selection, habits, dopamine |
| Default mode network | Midline front and back | Mind-wandering, memories, self |
| Central executive network | Side frontal and parietal | Focus and working memory |
| Salience network | Insula and anterior cingulate | Noticing what matters now |
| EEG / MEG | Scalp sensors | Millisecond timing, poor or fair location |
| fMRI / PET | Scanners | Millimetre location, slow timing |

## Chapter summary

- AI borrowed its basic ideas from the brain, and the brain is still the only working example of general intelligence, so knowing the original shows what AI copies and what it lacks.
- The brain weighs about 1.2 to 1.4 kg, has about 86 billion neurons and a similar number of glial cells, and uses about 20 W, roughly a fifth of the body's energy.
- The three big parts are the **cerebrum** (thinking and senses), the **cerebellum** (smooth movement, with about 80% of all neurons) and the **brainstem** (breathing, heart rate, waking).
- Each hemisphere has four lobes: **frontal** (planning, movement, speech), **parietal** (touch, space), **temporal** (hearing, language, memory) and **occipital** (vision). Control is crossed: each half moves and feels the opposite side of the body.
- The **cortex** is a 2 to 4 mm sheet, folded into gyri and sulci so that about three times more of it fits in the skull. **Grey matter** computes; **white matter** carries signals between regions.
- Deep structures include the **hippocampus** (new memories), **amygdala** (emotional importance), **thalamus** (sensory relay), **hypothalamus** (body balance) and **basal ganglia** (action selection and habits).
- Some functions lean to one hemisphere, such as language to the left in most people, but "left-brained" and "right-brained" personalities are a myth. Split-brain studies showed what each half can do alone.
- Large networks organise brain activity: the **default mode**, **central executive** and **salience** networks. How they switch is an active research question.
- We learned all this from lesion studies, EEG, MEG, PET, fMRI and recordings inside the brain. Each method trades timing against location, and imaging results are only as reliable as their statistics, as the dead salmon showed.
- Each brain part has a rough AI counterpart. Only a few, such as the visual cortex and CNNs, and dopamine and reinforcement learning, are close matches.

## Key terms

| Term | Simple meaning |
|---|---|
| Neuron | A nerve cell that collects signals and fires electrical pulses to other cells |
| Glial cell | A support cell that feeds, protects and insulates neurons |
| Cerebrum | The large upper part of the brain, split into two hemispheres |
| Hemisphere | One half, left or right, of the cerebrum |
| Cerebellum | The small, densely packed part at the back that makes movement smooth and accurate |
| Brainstem | The stalk between brain and spinal cord that runs breathing, heart rate and waking |
| Lobe | One of four large areas of each hemisphere: frontal, parietal, temporal, occipital |
| Prefrontal cortex | The front of the frontal lobe, which holds goals, plans and self-control |
| Cerebral cortex | The thin, folded outer sheet of the cerebrum |
| Gyrus / sulcus | A ridge / a groove in the folded cortex |
| Grey matter | Brain tissue made of neuron cell bodies and local connections |
| White matter | Brain tissue made of long, myelin-insulated fibres between regions |
| Myelin | A fatty insulating layer around nerve fibres that speeds up signals |
| Corpus callosum | The thick band of fibres joining the two hemispheres |
| Hippocampus | A seahorse-shaped structure that forms new memories of events and places |
| Amygdala | An almond-shaped structure that marks emotional importance, especially threats |
| Thalamus | The central relay that passes sensory signals to the cortex |
| Hypothalamus | A small structure below the thalamus that keeps the body's state stable |
| Basal ganglia | Deep clusters that select actions and form habits |
| Homeostasis | Keeping an internal state, such as temperature, stable around a set point |
| Lateralisation | A function depending more on one hemisphere than the other |
| Default mode network | Regions most active during rest, mind-wandering and thinking about oneself |
| Salience network | Regions that pick out what matters right now |
| Functional connectivity | How strongly two regions' activity rises and falls together over time |
| Lesion | An area of damaged brain tissue |
| Double dissociation | Damage to A harms skill 1 only, and damage to B harms skill 2 only |
| EEG | Recording the brain's electrical activity with electrodes on the scalp |
| MEG | Recording the brain's tiny magnetic fields with sensitive sensors |
| fMRI | MRI that tracks changes in blood oxygen to map brain activity |
| BOLD | Blood-oxygen-level dependent signal, the quantity fMRI measures |
| Voxel | A small 3D cube of brain tissue, the "pixel" of a brain scan |
| Multiple comparisons problem | Running many tests makes some false "significant" results almost certain |

## Exercises

1. Draw the side view of the brain from memory, label the four lobes, the cerebellum and the brainstem, and write one job next to each. Check it against section 13.4.
2. Change the numbers in the power-per-neuron program to use 100 billion neurons (the old estimate) and 25 W. How much does the power per neuron change? Write one sentence on why the exact numbers matter less than the order of magnitude.
3. Using the folding program, find how large the cortex area would have to be for 80% of it to be hidden. Compare your answer with the real value.
4. Make a two-column table of five pairs of brain terms that sound alike or are often confused (for example thalamus and hypothalamus) and write the difference in one sentence each.
5. Extend the split-brain program so that it also models a picture shown to the left visual field with the request "draw what you saw" with the left hand. Predict the output before you run it.
6. In the networks program, change the factor `-0.6` to `0.0` and then to `+0.6`. Record the correlation between the DMN and executive regions each time and explain what you see.
7. Add a seventh region to the networks program that follows the DMN with much more noise (factor 2.0 instead of 0.7). Does the grouping still find it? What threshold would you need?
8. In the EEG program, add a 50 Hz "mains hum" of 20 µV to the signal. Which band picks it up? Then write a simple filter with `scipy.signal.butter` and `scipy.signal.filtfilt` that removes frequencies above 45 Hz, and show that the hum disappears.
9. In the salmon program, change the number of voxels to 1,000 and to 1,000,000. Record the uncorrected false positives each time and compare with the formula E = m · α.
10. Add one real signal to the salmon program: make 50 voxels truly more active during the task (add 1.5 to their task values). How many of them does Bonferroni find? How many does FDR find? Explain why FDR finds more.
11. Write the full route of a different moment, such as catching a ball or recognising a friend's face in a crowd, as a list of regions in the style of section 13.11. Then turn it into a program and "lesion" one region.
12. Pick three rows of the bridge table in section 13.12. For each, write a paragraph you could use when teaching: the comparison, why it helps, and where it breaks.
13. Find a recent news article that says "scientists found the brain region for X". Apply the questions from the fMRI Common mistake box (compared with what, how many people, corrected or not) and write a half-page judgement.

## Interview questions

> **Interview:** Why would an AI engineer study the brain at all?

Because most core ideas in AI came from attempts to copy it, and it is still the only working example of general intelligence. The artificial neuron, convolutional networks, reinforcement learning from reward and spiking networks all began with biology. Knowing the original also shows what AI still lacks: the brain learns from very few examples, keeps learning for a lifetime without wiping out old skills, and runs on about 20 watts. Those three gaps, data efficiency, continual learning and energy efficiency, are active research problems. Finally, it protects you from hype: when someone says a model "thinks like a human", you can say exactly which parts of the comparison hold.

> **Interview:** Give the key numbers of the human brain and explain what the energy figure means for AI.

The brain weighs about 1.2 to 1.4 kg, has about 86 billion neurons, of which about 69 billion are in the cerebellum and about 16 billion in the cortex, and about the same number of glial cells. It uses about 20 watts, about 20% of the body's resting energy while being about 2% of its weight. That is about 0.23 nanowatts per neuron. A single large data-centre GPU can draw about 700 watts, the power of about 35 brains, and training a frontier model uses thousands of them. The gap comes partly from sparse activity, since only a small share of neurons fire at once, and partly from memory and computation sitting together in the brain instead of moving data across a bus. Those ideas drive neuromorphic hardware research.

> **Interview:** What is the difference between the cerebrum, the cerebellum and the brainstem?

The cerebrum is the large upper brain with two hemispheres and the folded cortex; it handles perception, language, memory, planning and voluntary movement. The cerebellum is the small, densely packed part at the back; it holds about 80% of all neurons and makes movements smooth, accurate and well timed by predicting the result of a movement and correcting errors. The brainstem connects the brain to the spinal cord and runs automatic, life-critical functions such as breathing, heart rate and the sleep-wake switch. In an engineering picture, the cerebrum is the application layer, the cerebellum a real-time control system and the brainstem the always-on kernel that keeps the machine alive.

> **Interview:** Why is the cortex folded, and what is the difference between grey and white matter?

The cortex is a sheet only about 2 to 4 mm thick, and its capacity grows with its area. Folding lets about 1,600 square centimetres of sheet fit inside the skull, roughly three times more than would cover a smooth ball of the same volume, with about two-thirds hidden in the grooves. Folding also keeps connections between neighbouring regions short, which saves time and energy. Grey matter is where neuron cell bodies and local connections sit, so it is where computation happens. White matter is the long-distance wiring: bundles of axons wrapped in fatty myelin, which carries signals quickly between regions. The largest white matter bundle is the corpus callosum.

> **Interview:** Is it true that some people are left-brained and others right-brained?

No. Lateralisation is real for specific functions: in most right-handed people, language production depends mainly on the left hemisphere, and the right hemisphere plays a larger role in spatial attention and face recognition. Split-brain studies by Sperry and Gazzaniga in the 1960s showed what each hemisphere can do alone when the corpus callosum is cut. But in normal life the halves work together on almost every task. A 2013 University of Utah study of resting brain scans from 1,011 people found no evidence that individuals have a stronger left or right network overall. Personality and creativity are not split by hemisphere.

> **Interview:** Compare EEG and fMRI. When would you choose each?

EEG records electrical activity from electrodes on the scalp. It measures neurons fairly directly and with millisecond timing, but it locates sources poorly because the skull blurs the signal. It is cheap, portable and good for sleep, epilepsy, fast responses and brain-computer interfaces. fMRI measures changes in blood oxygen, the BOLD signal, which follows neural activity with a delay of several seconds. It is slow and indirect but locates activity to a few millimetres anywhere in the brain, including deep structures. I would choose EEG when timing matters or when people need to move or be monitored for long periods, and fMRI when I need to know where in the brain something happens.

> **Interview:** What does the dead salmon study teach, and how does it apply to machine learning work?

In 2009 Craig Bennett and colleagues scanned a dead salmon while "asking" it to judge emotions in photos, and uncorrected statistics showed "active" voxels in its brain. The point was that an fMRI scan runs about 130,000 tests at once, so at a threshold of 0.001 you expect about 130 false positives in pure noise. Correcting for multiple comparisons, with Bonferroni or the false discovery rate, removed them. The same trap appears in ML: testing many prompts or hyperparameters on one small test set, or checking many A/B test metrics and celebrating whichever went up. The fixes are to choose the main metric in advance, correct for the number of tests and keep a held-out test set that is used only once.

> **Interview:** Which brain-to-AI comparisons are scientifically strong, and which are only analogies?

Two are strong. The visual cortex processes images in stages, from edges to shapes to objects, and convolutional networks were inspired by it; their inner layers match some measured responses of visual neurons. Dopamine neurons in the basal ganglia circuit fire in a pattern that matches the reward prediction error used in reinforcement learning. Others are useful teaching analogies but not mechanisms: the hippocampus as a RAG store, the prefrontal cortex as an agent planner, the thalamus as attention, and the hemispheres as a mixture of experts. I use them to explain roles, and I say clearly that the brain does not implement them the way the software does.

> **Interview:** What is a lesion study, and what is its equivalent in AI?

A lesion study looks at what ability is lost when a specific brain region is damaged, by stroke, injury or surgery. Broca's patient Leborgne, who lost fluent speech after left frontal damage, is a classic example. The strongest form is a double dissociation, where damage to one region harms one skill but not another and damage to a second region does the reverse, as with Broca's and Wernicke's patients. Unlike imaging, which shows correlation, lesions show that a region is needed. In AI the equivalent is an ablation study: remove or zero out a layer, an attention head or a pipeline stage and measure what breaks. It is how interpretability researchers argue that a component does a specific job.
