# Chapter 14: The Neuron, the Brain's Transistor

Chapter 4 built an artificial neuron in five lines of NumPy: multiply each input by a weight, add the results, add a bias and pass the total through an activation function. That little formula runs inside every model in this book, from a scam classifier to a large language model. It was copied, very loosely, from a living cell. This chapter looks at the original. You will see what a real neuron is made of, how it makes electricity from salt water, how it decides to fire, how its signal travels and how it talks to the next cell.

You do not need any biology for this chapter. Every term is explained the first time it appears. You do need some patience with physics, because a neuron is an electrical device. It has a battery, a capacitor, resistors and switches, and you can describe it with the same circuit equations an electrical engineer uses. We will write those equations as plain text, explain every symbol and then run them in Python with NumPy. By the end you will have simulated a real nerve impulse with the model that won Alan Hodgkin and Andrew Huxley a Nobel Prize.

There is a practical reason to do this as an AI engineer. When people say a model "works like the brain", you should be able to say exactly which parts of the brain it copies and which it ignores. The artificial neuron keeps the idea of weighted inputs and a threshold. It throws away time, chemistry, energy limits and the spike itself. Some of the most active research areas in AI, such as spiking neural networks and neuromorphic chips (Chapter 17), are attempts to bring those missing parts back. This chapter gives you the facts you need to follow that work.

**What you will learn in this chapter**

- The parts of a neuron: dendrites, cell body, axon, myelin and synapses, and the main types of neurons
- The glial cells that support, insulate and clean up after neurons
- How ions, the sodium-potassium pump and leaky channels turn a cell into a battery of about −70 mV
- The Nernst equation, which gives the voltage one kind of ion creates, with code for K⁺ and Na⁺
- Why the cell membrane behaves like an RC circuit and why its voltage rises slowly
- The action potential (the spike) step by step: threshold, rise, fall, undershoot and refractory period
- The leaky integrate-and-fire neuron, the simplest model of a spiking cell, simulated in NumPy
- The Hodgkin–Huxley equations with the original 1952 squid parameters, simulated spike by spike
- How myelin makes signals up to about 120 m/s and why that saves space
- How a chemical synapse passes a signal across a gap, and how electrical synapses differ
- The main neurotransmitters: glutamate, GABA, dopamine, serotonin, acetylcholine and noradrenaline
- How each of these maps onto inputs, weights, bias, threshold and activation functions in AI

> **Analogy:** Picture a **tipping bucket** at a water park. Several pipes pour water into it, some fast and some slow. The bucket has a small hole in the bottom, so water always leaks out. If the pipes pour slowly, the leak keeps up and the bucket never fills. If enough water arrives quickly, the level reaches the rim, the bucket tips over and dumps a big splash on everyone below, all at once. Then it swings back empty and needs a moment before it can tip again. A neuron works the same way. The pipes are its inputs, the hole is its leak, the rim is its threshold, the splash is its spike and the moment of swinging back is its refractory period. We will come back to this bucket throughout the chapter.

## 14.1 Why one cell matters to an AI engineer

The human brain has roughly 86 billion neurons. Each one connects to many others, often thousands, through junctions called **synapses**. Estimates of the total number of synapses are on the order of 100 trillion, though counts vary between studies. Chapter 13 gave you the big tour: lobes, deep structures and networks. This chapter zooms in on one cell, because every big idea in the brain is built from what single cells can do.

There are three reasons an engineer should care.

1. **The neuron is the unit of computation.** It collects inputs, combines them, decides and sends an output. Chapter 4's artificial neuron is a cartoon of this. Knowing the real thing tells you which simplifications were made and why.
2. **The neuron is an electrical circuit.** You already know variables, loops and differential updates from code. The neuron's behaviour comes from a few circuit equations that you can simulate in fifty lines.
3. **The neuron is the reason the brain is efficient.** A neuron is silent most of the time and only "spends" energy when it fires. That is very different from a GPU, which multiplies every weight in a layer for every input. Chapter 16 explains how this helps the brain run on about 20 W.

> **Difference:** **A neuron vs a transistor.** The title of this chapter calls the neuron the brain's transistor, because both are the basic switching unit of their machine. The comparison has limits. A transistor in a chip switches billions of times per second, takes one control input and behaves the same way every time. A neuron fires at most a few hundred times per second, combines thousands of inputs, changes its own connections as it learns and is noisy: the same input does not always give the same output. A transistor is a simple switch. A neuron is closer to a small computer with a switch at its output. Use the transistor comparison to remember the role, not the details.

**Brain → AI bridge:** The artificial neuron of Chapter 4, section 4.2, and the McCulloch–Pitts neuron of Chapter 12, section 12.3, are both simplified copies of the cell in this chapter. Chapter 17 shows models that keep more of the real cell, such as spikes and timing.

## 14.2 The parts of a neuron

A **cell** is the smallest living unit of the body. It is a small bag of salty water wrapped in a thin skin called the **cell membrane**. Inside, the cell has a **nucleus**, which holds its DNA, and many small machines that make proteins and energy. A **neuron** is a cell that has become specialised for receiving and sending signals. To do that it has grown a very unusual shape.

```text
   inputs from other neurons
        |     |     |
        v     v     v
     \  |  /   \  |  /
      \ | /     \ | /         DENDRITES: branches that receive inputs
       \|/       \|/
        +----+----+
             |
        +---------+
        |  SOMA   |           CELL BODY: nucleus, adds up the inputs
        | nucleus |
        +----+----+
             |                AXON HILLOCK: where the spike starts
             |
          [=====]             MYELIN: fatty insulation, in segments
             |                NODE OF RANVIER: a gap in the myelin
          [=====]
             |                AXON: one long cable, up to about a metre
          [=====]
             |
       +-----+-----+
       |     |     |          AXON TERMINALS: the ends of the branches
       o     o     o          SYNAPSES: junctions with the next neurons
```

Here is what each part does, from input to output.

| Part | Plain meaning | Job |
|---|---|---|
| Dendrites | Tree-like branches (from the Greek word for tree) | Receive signals from other neurons at thousands of synapses |
| Soma (cell body) | The main body of the cell | Holds the nucleus and adds up the small voltage changes arriving from the dendrites |
| Axon hillock and initial segment | The start of the axon, next to the soma | Has many voltage-sensitive channels, so this is where the spike usually starts |
| Axon | A single long, thin cable | Carries the spike away from the cell body, from under a millimetre to about a metre long |
| Myelin | A fatty wrapping around many axons | Insulates the axon so the signal travels faster (section 14.9) |
| Nodes of Ranvier | Short bare gaps between myelin segments | Where the spike is regenerated as it travels |
| Axon terminals | The branching ends of the axon | Release chemical messengers onto the next cell |
| Synapse | The junction between one neuron and the next | Passes the signal across, with a strength that can change (section 14.10) |

The cell that sends the signal at a synapse is called the **presynaptic** neuron ("before the synapse"). The cell that receives it is the **postsynaptic** neuron ("after the synapse"). One neuron is presynaptic at its axon terminals and postsynaptic at its dendrites.

> **Difference:** **Dendrites vs axon.** Dendrites are the inputs. A neuron usually has many of them, they are short and branching, and they carry small, graded voltage changes towards the cell body. The axon is the output. A neuron usually has one, it can be very long, and it carries all-or-nothing spikes away from the cell body. In software terms, the dendrites are the function's parameters and the axon is its return value, except that the return value is copied to every cell the axon branches out to.

### Types of neurons

Neurons are grouped by what they connect.

| Type | Connects | Example |
|---|---|---|
| Sensory neuron | A sense organ to the spinal cord or brain | A touch receptor in your fingertip |
| Motor neuron | The spinal cord or brain to a muscle | The cell that makes your thumb move |
| Interneuron | Neurons to other neurons, nearby | Most neurons in the brain are of this kind or of the projection kind below |
| Projection neuron | One brain region to another, far away | Cortical pyramidal cells that send axons to other areas |

They are also grouped by shape. A **pyramidal cell**, named for its triangle-shaped body, is the main excitatory cell of the cortex, with one long "apical" dendrite reaching up towards the surface. A **Purkinje cell** in the cerebellum has a huge, flat, fan-shaped dendritic tree that can receive on the order of a hundred thousand inputs or more. Small **inhibitory interneurons** have short axons and quieten their neighbours. Shape matters, because the shape of the dendrites decides how inputs are combined.

**Theory, not fact:** One leading theory says that a single pyramidal neuron, thanks to the electrical behaviour of its dendrites, can compute as much as a small two-layer artificial network. Computer models support the idea, and experiments show that dendrites can produce their own local spikes. How much the brain relies on this in everyday computing is still being studied. Chapter 16 returns to dendrites as mini computers.

> **The problem it solved:** In the 1800s microscopes were good enough to see cells in most tissues, but brain tissue looked like a dense tangle. Nobody could follow one neuron from end to end, so nobody could say whether the nervous system was made of separate cells or one continuous net. In 1873 the Italian doctor **Camillo Golgi** found a staining method, later called the "black reaction", that used silver salts. For reasons still not fully clear, it colours only a small share of neurons, but colours each of them completely, dendrites and axon included, in black against a clear background. For the first time a single neuron could be seen whole, like one tree drawn in ink inside a foggy forest.

> **From the past:** In 1906 the Nobel Prize in Physiology or Medicine was shared for the first time, between **Camillo Golgi** and the Spanish scientist **Santiago Ramón y Cajal**, "in recognition of their work on the structure of the nervous system". The two men used the same staining method and reached opposite conclusions. Golgi believed in the **reticular theory**: the nervous system was one continuous network, joined like pipes. Cajal, after years of careful drawings, argued for the **neuron doctrine**: the brain is made of separate cells that touch but do not fuse, and signals flow in one direction, from dendrites to axon. In his Nobel lecture in Stockholm, Golgi still defended the reticular view, with Cajal in the audience. Electron microscopes in the 1950s finally showed the narrow gap at chemical synapses and settled the question in Cajal's favour. The lesson for engineers: two experts can look at the same data and see different systems. The tie-breaker is a better instrument, so when your team argues, find a way to measure.

> **Looking ahead:** In October 2024 the FlyWire consortium published in *Nature* a complete wiring diagram, called a **connectome**, of an adult fruit fly brain: about 140,000 neurons and more than 50 million synapses. In April 2025 the MICrONS project published a map of about one cubic millimetre of mouse visual cortex, together with recordings of what those neurons did while the mouse watched videos. Both used AI tools to trace cells in electron microscope images. Expect connectomes of larger pieces of mammalian brain in the next few years, and expect AI researchers to test network designs copied from real wiring. If you want to work in this area, learn image segmentation (Chapter 4, section 4.16) and graph analysis.

> **In one line:** A neuron is a cell with many short input branches, one long output cable and junctions where it passes signals to other cells.

**Brain → AI bridge:** Dendrites map to the inputs of an artificial neuron, synapses to its weights, the soma to the weighted sum and the axon to its output (Chapter 4, section 4.2). The idea that dendrites compute on their own has no counterpart in standard deep learning. It returns in Chapter 16.

## 14.3 Glial cells: the support team

Neurons are not alone. Between them sit **glial cells**, or **glia**, from the Greek word for glue, because early scientists thought they just held the brain together. They do much more than that.

| Glial cell | Where | Job in plain words |
|---|---|---|
| Astrocyte | Brain and spinal cord | Star-shaped cell. Controls the chemistry around neurons, mops up spare neurotransmitter, helps control blood flow and touches many synapses |
| Oligodendrocyte | Brain and spinal cord | Wraps myelin around axons. One cell can insulate segments of many different axons |
| Schwann cell | Nerves in the body outside the brain and spinal cord | Wraps myelin around one segment of one axon, and helps nerves regrow after injury |
| Microglia | Brain and spinal cord | The brain's own immune cells. They patrol, eat dead cells and debris, and prune unused synapses during development |
| Ependymal cell | Lining the fluid-filled spaces in the brain | Help make and move the clear fluid that cushions the brain |

The brain and spinal cord together are the **central nervous system** (CNS). All the nerves outside them form the **peripheral nervous system** (PNS). That is why myelin is made by two different cell types: oligodendrocytes in the CNS and Schwann cells in the PNS.

> **Difference:** **Oligodendrocytes vs Schwann cells.** Both make myelin. An oligodendrocyte lives in the brain or spinal cord and sends out several arms, each wrapping a segment of a different axon, like one technician insulating cables in many racks. A Schwann cell lives in the body's nerves and wraps a single segment of a single axon. Schwann cells also guide a cut nerve to regrow, which is one reason a damaged nerve in your arm can recover while damage in the spinal cord usually does not.

> **Common mistake:** Repeating that the brain has ten glial cells for every neuron, or that glia are "just glue". The ten-to-one figure was quoted for decades without good counts. Newer counting methods, reviewed by Christopher von Bartheld, Jami Bahney and Suzana Herculano-Houzel in 2016, give a ratio of roughly one to one for the human brain as a whole, with large differences between regions. Glia are also active: astrocytes control the chemical environment of synapses, and microglia reshape connections. When you write about the brain, check numbers that "everyone knows", in the same way you would check a benchmark claim about an AI model.

**Theory, not fact:** Some researchers argue that astrocytes take part in computation directly, forming a "tripartite synapse" (two neurons plus one astrocyte) that can change how signals pass. Evidence exists that astrocytes respond to neural activity and release chemicals of their own, but how much they shape fast information processing is still debated.

> **Looking ahead:** Most brain-inspired AI models still contain only neurons. As evidence about astrocytes and microglia grows, expect more computational models that add slow "support" units which change the learning conditions of many synapses at once. This work is early. To follow it, make sure you understand how learning rates and normalisation shape training (Chapter 4, sections 4.8 and 4.9), because that is where such ideas would plug in.

> **In one line:** Glial cells insulate axons, clean up, defend and feed the brain, and they are about as many as neurons.

**Brain → AI bridge:** Standard neural networks have no glia. The closest parallels are loose: normalisation layers that keep activity in a healthy range (Chapter 4, section 4.9) and the monitoring and clean-up jobs around a deployed model (Chapter 9). Be honest that the match is weak.

## 14.4 The battery inside every cell

Every neuron is a tiny battery. If you push a very thin glass electrode through the membrane of a resting neuron and compare the inside with the outside, you measure about −70 mV, or −0.07 volts. The minus sign means the inside is negative compared with the outside. This voltage is called the **resting potential** (the word **potential** here means voltage). It is the starting level of the tipping bucket from the Analogy: the empty level before any water arrives.

> **From the past:** In the 1780s the Italian doctor **Luigi Galvani**, working in Bologna, saw the legs of dissected frogs twitch when they were touched with metal or with sparks from an electrical machine. In 1791 he published his results in a book usually called *De viribus electricitatis in motu musculari commentarius* (Commentary on the effect of electricity on muscle movement). He argued that animals produce their own "animal electricity". His friend **Alessandro Volta** disagreed and said the current came from the two different metals touching the wet leg. To prove it, Volta stacked discs of two metals with brine-soaked cloth between them, and in a letter dated 20 March 1800 he described this "pile" to the Royal Society in London. It was the first battery. Both men were partly right. Volta's battery started electrochemistry, and Galvani was right that nerves and muscles work with electrical signals. The lesson: a wrong explanation of a real effect can still lead to two new fields. When an experiment surprises you, test the explanation separately from the effect.

### Ions: charged salt

The water inside and outside a cell is full of dissolved salts. When salt dissolves, it splits into **ions**, atoms that carry an electric charge because they have lost or gained electrons. Four ions matter most for neurons.

| Ion | Symbol | Charge | Mostly found |
|---|---|---|---|
| Potassium | K⁺ | +1 | Inside the cell |
| Sodium | Na⁺ | +1 | Outside the cell |
| Chloride | Cl⁻ | −1 | Outside the cell |
| Calcium | Ca²⁺ | +2 | Outside the cell, very little inside |

Two forces act on every ion. The first is **diffusion**: ions spread from where there are many to where there are few, like a drop of ink spreading in a glass of water. The second is the **electrical force**: positive ions are pulled towards negative places and pushed away from positive ones. The resting potential comes from the balance between these two forces.

### The membrane, channels and the pump

The cell membrane is made of two layers of fatty molecules, called a **lipid bilayer**. Charged ions cannot pass through fat, so the membrane on its own is an insulator. Ions cross only through proteins set in the membrane.

- An **ion channel** is a protein with a narrow hole that lets one kind of ion through, down its gradient, very fast. Some channels are always open (**leak channels**). Others open and close in response to voltage (**voltage-gated channels**) or to a chemical (**ligand-gated channels**).
- An **ion pump** is a protein that uses energy to push ions **against** their gradient. The most important is the **sodium-potassium pump** (the Na⁺/K⁺ pump or Na⁺/K⁺-ATPase). Each cycle it pushes 3 Na⁺ out and brings 2 K⁺ in, and it uses one molecule of **ATP**, the cell's energy currency.

```text
            OUTSIDE  (lots of Na+, little K+)
   ------------------------------------------------
      leak K+ channel           Na+/K+ pump
         |  K+ ^                3 Na+ ^   2 K+ |
         |     |                      |        v
   ======+=====+======== MEMBRANE ====+========+===
         |     |                      |
   ------------------------------------------------
            INSIDE   (lots of K+, little Na+)

   The pump builds the gradients and uses energy.
   The leak channels let K+ flow back out, which
   leaves the inside negative.
```

At rest the membrane has many open K⁺ leak channels and very few open Na⁺ channels. Potassium ions flow out, down their gradient. Each K⁺ that leaves takes a positive charge with it, so the inside becomes negative. The growing negative charge pulls K⁺ back in. Very soon the outward diffusion and the inward electrical pull balance. The voltage at which they balance for one ion is that ion's **equilibrium potential** (also called its **reversal potential**).

> **Difference:** **Ion channel vs ion pump.** A channel is a door: it lets ions run downhill, along their gradient, without using energy, and it can pass millions of ions per second. A pump is a lift: it carries ions uphill, against their gradient, uses ATP for every cycle and is far slower. Channels make the fast signals. Pumps keep the batteries charged over the long run. In a data centre, channels are the network cables that carry traffic, and pumps are the power supply that keeps everything running.

> **Common mistake:** Saying that the Na⁺/K⁺ pump "makes" the −70 mV directly. Because the pump moves 3 positive charges out for every 2 in, it does add a small negative voltage of its own, but only a few millivolts. Most of the resting potential comes from the **gradients** the pump has built, together with the open K⁺ leak channels. If you block the pump, the voltage does not drop to zero at once. It drifts slowly, over minutes or longer, as the gradients run down. The pump charges the battery; the leak channels decide its voltage.

### Maths card: the Nernst equation

> **The problem it solved:** By the late 1800s chemists could measure voltages between salt solutions of different strengths, but they had no formula to predict them. In 1889 the German physical chemist **Walther Nernst**, then in his mid-twenties, connected those voltages to thermodynamics, the physics of heat and energy. His equation tells you exactly which voltage balances the diffusion of one ion. Physiologists later used it to explain why the inside of a nerve cell is negative.

```text
E_ion = (R · T / (z · F)) · ln( [ion]out / [ion]in )
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| E_ion | The voltage (inside minus outside) at which this ion stops flowing overall | −89 mV for K⁺, +67 mV for Na⁺ |
| R | The gas constant, which links energy to temperature | 8.314 J per mole per kelvin |
| T | Temperature in kelvin (°C + 273.15) | 310 K at body temperature (37 °C) |
| z | The charge of one ion | +1 for K⁺ and Na⁺, −1 for Cl⁻, +2 for Ca²⁺ |
| F | Faraday's constant: the charge of one mole of ions with z = 1 | 96,485 coulombs per mole |
| [ion]out, [ion]in | How much of the ion is outside and inside, in millimoles per litre (mM) | K⁺: 5 out, 140 in |
| ln | The natural logarithm (Chapter 2, section 2.16) | ln(5/140) ≈ −3.33 |

**Worked example.** At 37 °C, R·T/F is about 26.7 mV. For potassium, z = +1, 5 mM outside and 140 mM inside: E_K = 26.7 × ln(5/140) = 26.7 × (−3.33) ≈ −89 mV. For sodium, 145 mM outside and 12 mM inside: E_Na = 26.7 × ln(145/12) = 26.7 × 2.49 ≈ +67 mV. So potassium alone would hold the inside at about −89 mV, and sodium alone would push it up to about +67 mV. These two numbers are the floor and the ceiling of every spike.

The concentrations below are typical textbook values for a mammalian neuron. Real cells vary, so treat them as approximate.

```python
import math

R = 8.314      # gas constant, joules per mole per kelvin
F = 96485.0    # Faraday constant, coulombs per mole of charge
T = 310.15     # body temperature, 37 °C in kelvin

def nernst_mv(z: int, outside_mm: float, inside_mm: float) -> float:
    """Equilibrium voltage (inside minus outside) for one ion, in millivolts."""
    return 1000 * (R * T) / (z * F) * math.log(outside_mm / inside_mm)

# Typical mammalian neuron, concentrations in millimoles per litre (approximate)
ions = {
    "K+":  (1, 5.0, 140.0),    # charge, outside, inside
    "Na+": (1, 145.0, 12.0),
    "Cl-": (-1, 110.0, 10.0),
    "Ca2+": (2, 2.0, 0.0001),
}

print(f"RT/F at 37 °C = {1000 * R * T / F:.2f} mV")
for name, (z, out, inside) in ions.items():
    e = nernst_mv(z, out, inside)
    print(f"{name:5} out={out:7.4g} mM  in={inside:7.4g} mM  E = {e:+7.1f} mV")
```

```text
RT/F at 37 °C = 26.73 mV
K+    out=      5 mM  in=    140 mM  E =   -89.1 mV
Na+   out=    145 mM  in=     12 mM  E =   +66.6 mV
Cl-   out=    110 mM  in=     10 mM  E =   -64.1 mV
Ca2+  out=      2 mM  in= 0.0001 mM  E =  +132.3 mV
```

Notice that Ca²⁺ has a huge equilibrium potential, because cells keep almost no free calcium inside. When calcium channels open, calcium rushes in. Section 14.10 shows that this rush is the trigger for releasing chemicals at a synapse.

### Why the cell sits near −70 mV and not −89 mV

If the membrane let only K⁺ through, the cell would sit at E_K, about −89 mV. Real membranes leak a little Na⁺ (and some Cl⁻) too, so the resting voltage is pulled slightly up from E_K towards E_Na. The **Goldman–Hodgkin–Katz (GHK) equation** extends the Nernst equation to several ions at once, each weighted by how easily it crosses the membrane.

```text
V = (R · T / F) · ln( (pK·[K]out + pNa·[Na]out + pCl·[Cl]in)
                    / (pK·[K]in  + pNa·[Na]in  + pCl·[Cl]out) )
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| V | The resting voltage when several ions can cross | About −65 to −70 mV |
| pK, pNa, pCl | **Permeability**: how easily each ion crosses, compared with K⁺ | 1, about 0.04, about 0.1 at rest |
| [Cl]in / [Cl]out | Chloride appears flipped, because its charge is negative | 10 mM in, 110 mM out |

**Worked example.** With pNa/pK = 0.04 and pCl/pK = 0.1, the top of the fraction is 5 + 0.04 × 145 + 0.1 × 10 = 11.8, and the bottom is 140 + 0.04 × 12 + 0.1 × 110 = 151.5. Then V = 26.7 × ln(11.8 / 151.5) = 26.7 × (−2.55) ≈ −68 mV. The code below changes only the sodium permeability and shows the voltage moving from near E_K towards E_Na. That is exactly what happens during a spike, when sodium channels open.

```python
import math

RT_F = 8.314 * 310.15 / 96485.0 * 1000   # about 26.7 mV at 37 °C

def ghk_mv(p_k, p_na, p_cl, k, na, cl):
    """Goldman-Hodgkin-Katz voltage. k, na, cl are (outside, inside) in mM."""
    top = p_k * k[0] + p_na * na[0] + p_cl * cl[1]      # chloride is flipped
    bottom = p_k * k[1] + p_na * na[1] + p_cl * cl[0]   # because its charge is -1
    return RT_F * math.log(top / bottom)

K, NA, CL = (5.0, 140.0), (145.0, 12.0), (110.0, 10.0)

# Keep pK = 1 and pCl = 0.1, and change how leaky the membrane is to Na+
for p_na in (0.0, 0.02, 0.04, 0.1, 1.0, 20.0):
    v = ghk_mv(1.0, p_na, 0.1, K, NA, CL)
    print(f"pNa/pK = {p_na:5.2f}  ->  V = {v:+6.1f} mV")
```

```text
pNa/pK =  0.00  ->  V =  -86.2 mV
pNa/pK =  0.02  ->  V =  -75.7 mV
pNa/pK =  0.04  ->  V =  -68.2 mV
pNa/pK =  0.10  ->  V =  -53.6 mV
pNa/pK =  1.00  ->  V =   -2.0 mV
pNa/pK = 20.00  ->  V =  +53.6 mV
```

The last line is the key to the whole chapter. A neuron does not move charge around to change its voltage. It changes **which doors are open**. Open K⁺ doors, and the voltage falls towards −89 mV. Open Na⁺ doors, and it jumps towards +67 mV.

> **Difference:** **Equilibrium (Nernst) potential vs resting potential.** An equilibrium potential belongs to one ion. It is the voltage at which that ion alone would stop flowing, and it depends only on its concentrations: about −89 mV for K⁺ and +67 mV for Na⁺. The resting potential belongs to the whole cell. It is a weighted average of all the equilibrium potentials, weighted by how open each ion's channels are, and it sits near −70 mV because K⁺ channels dominate at rest.

> **In one line:** The pump builds salt gradients, open K⁺ channels turn those gradients into a negative voltage, and the Nernst equation gives the voltage each ion pulls towards.

**Brain → AI bridge:** The resting potential plays the role of the **bias** in an artificial neuron (Chapter 4, section 4.2): it sets how far the cell is from firing before any input arrives. The two equilibrium potentials, E_K and E_Na, act like the lower and upper limits of an activation function, such as the 0 and 1 of a sigmoid (Chapter 4, section 4.3).

## 14.5 The membrane as an RC circuit

You now have a battery. To see how the voltage changes over time, we need two more circuit parts.

- A **capacitor** stores charge on two conductors separated by an insulator. The cell membrane is exactly this: salty water inside, salty water outside, and a thin fatty insulator between them. Its **capacitance**, C, is about 1 microfarad per square centimetre of membrane.
- A **resistor** lets current flow in proportion to the voltage across it. The open leak channels are many small resistors in parallel. Together they give the membrane a **resistance**, R. The reverse of resistance is **conductance**, g = 1/R, which says how easily current flows.

```text
          OUTSIDE
   -----+-----------+---------+-----
        |           |         |
        |          [R]        |
      =====         |       ( I )   injected or
      =====  C     [E_L]      |     synaptic current
        |           |         |
   -----+-----------+---------+-----
          INSIDE

   C   = the membrane (fat between two salt solutions)
   R   = the leak channels
   E_L = the battery made by the ion gradients
```

When current flows into the cell, from an electrode or from synapses, part of it charges the capacitor and part leaks out through the resistor. The more charged the capacitor, the more leaks. So the voltage rises fast at first and then slows down as it approaches a new level. This is the leak in the tipping bucket: the fuller the bucket, the faster the water drains through the hole.

### Maths card: the RC membrane

```text
C · dV/dt = −(V − E_L) / R + I

solution for a steady current switched on at t = 0:
V(t) = E_L + I · R · (1 − e^(−t / τ))      with  τ = R · C
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| V | Voltage inside the cell compared with outside | Starts at −70 mV |
| dV/dt | How fast the voltage is changing, in mV per millisecond | Large at first, then near 0 |
| C | Capacitance of the whole cell membrane | 100 pF (picofarads) for a small neuron |
| R | Resistance of all the leak channels together | 100 MΩ (megaohms) |
| E_L | Leak (resting) voltage, the level the cell drifts back to | −70 mV |
| I | Current flowing into the cell | 0.2 nA (nanoamps) |
| τ (tau) | **Membrane time constant**: how long it takes to get 63% of the way to the new level | R · C = 10 ms |
| e | The number 2.718..., base of natural logarithms | |

**Worked example.** With R = 100 MΩ and C = 100 pF, τ = 100 × 10⁶ × 100 × 10⁻¹² seconds = 0.01 s = 10 ms. A current of 0.2 nA through 100 MΩ gives I·R = 20 mV, so the voltage heads for −70 + 20 = −50 mV. After one time constant (10 ms), it has covered 1 − e⁻¹ ≈ 63% of that distance: −70 + 0.63 × 20 ≈ −57.4 mV. After three time constants it is 95% of the way.

The code solves the equation with **Euler's method**: start at a known voltage, compute the slope dV/dt, take a small step dt along that slope, and repeat. This is the same idea as gradient descent (Chapter 2, section 2.13): small steps in the direction a derivative points. It also compares the result with the exact formula.

```python
import numpy as np

E_L = -70.0     # resting (leak) voltage, mV
R = 100.0       # membrane resistance, megaohms
C = 0.1         # membrane capacitance, nanofarads (100 pF)
tau = R * C     # time constant in ms (MΩ × nF = ms)
I = 0.2         # injected current, nanoamps (switched on at t = 0)

dt = 0.1                      # time step, ms
t = np.arange(0, 60 + dt, dt)
V = np.empty_like(t)
V[0] = E_L
for k in range(1, len(t)):
    # C dV/dt = -(V - E_L)/R + I   ->   one Euler step
    dV = (-(V[k - 1] - E_L) / R + I) / C
    V[k] = V[k - 1] + dt * dV

exact = E_L + I * R * (1 - np.exp(-t / tau))   # the textbook solution

print(f"tau = R*C = {tau:.1f} ms, final voltage = E_L + I*R = {E_L + I * R:.1f} mV")
for ms in (0, 5, 10, 20, 30, 50):
    k = int(round(ms / dt))
    share = (V[k] - E_L) / (I * R) * 100
    print(f"t={ms:3d} ms  V={V[k]:6.2f} mV  exact={exact[k]:6.2f} mV  reached {share:5.1f}%")

# A small ASCII chart: one row per 5 ms, one '#' per mV above rest
print()
for ms in range(0, 61, 5):
    k = int(round(ms / dt))
    bar = "#" * int(round(V[k] - E_L))
    print(f"{ms:3d} ms |{bar}")
```

```text
tau = R*C = 10.0 ms, final voltage = E_L + I*R = -50.0 mV
t=  0 ms  V=-70.00 mV  exact=-70.00 mV  reached   0.0%
t=  5 ms  V=-62.10 mV  exact=-62.13 mV  reached  39.5%
t= 10 ms  V=-57.32 mV  exact=-57.36 mV  reached  63.4%
t= 20 ms  V=-52.68 mV  exact=-52.71 mV  reached  86.6%
t= 30 ms  V=-50.98 mV  exact=-51.00 mV  reached  95.1%
t= 50 ms  V=-50.13 mV  exact=-50.13 mV  reached  99.3%

  0 ms |
  5 ms |########
 10 ms |#############
 15 ms |################
 20 ms |#################
 25 ms |##################
 30 ms |###################
 35 ms |###################
 40 ms |####################
 45 ms |####################
 50 ms |####################
 55 ms |####################
 60 ms |####################
```

Euler's method with a 0.1 ms step agrees with the exact answer to within about 0.05 mV. The chart shows the classic charging curve: fast at first, then slower, then flat.

The time constant has a direct meaning for computing. Inputs that arrive within about τ of each other add up, because the voltage from the first has not leaked away when the second arrives. Inputs spread far apart in time do not add up. A neuron is a **leaky integrator**: it sums its recent inputs and gradually forgets older ones.

> **Common mistake:** Thinking that a spike or a change in voltage empties the cell of ions. To change the voltage of a capacitor you only need to move a small charge, Q = C · ΔV. The next program counts how many ions must cross the membrane of a small, round cell body to change its voltage by a full 100 mV, and compares that with the potassium inside.

```python
import math

e = 1.602e-19          # charge of one ion with z = 1, coulombs
N_A = 6.022e23         # Avogadro's number, particles per mole
d_cm = 20e-4           # a cell body 20 micrometres across, in cm

area_cm2 = math.pi * d_cm ** 2                  # surface of a sphere
c_farad = 1e-6 * area_cm2                       # membrane: about 1 µF per cm²
volume_l = (math.pi / 6) * d_cm ** 3 / 1000     # cm³ to litres

q = c_farad * 0.100                             # charge for a 100 mV swing
ions_moved = q / e
k_inside = 0.140 * volume_l * N_A               # 140 mM of K+ inside

print(f"membrane capacitance : {c_farad * 1e12:.1f} pF")
print(f"ions moved for 100 mV: {ions_moved:.2e}")
print(f"K+ ions inside       : {k_inside:.2e}")
print(f"share that moved     : {ions_moved / k_inside:.6%}")
```

```text
membrane capacitance : 12.6 pF
ions moved for 100 mV: 7.84e+06
K+ ions inside       : 3.53e+11
share that moved     : 0.002221%
```

Only about two thousandths of one percent of the cell's potassium moves. That is why a neuron can fire many spikes without its concentrations, and so its batteries, changing much. The pump only has to top them up slowly in the background.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could lock an account after too many wrong PIN attempts. A simple counter that locks after five failures has a problem: five mistakes spread over a year should not lock anyone out. A leaky integrator solves this. Each failed attempt adds 1 to a risk score, and the score decays with a time constant of, say, 10 minutes, exactly like the membrane voltage leaking back to rest. Five failures in two minutes push the score over the threshold; five failures in five months never do. You store just two numbers per account, the score and the time of its last update, and apply the decay each time a new attempt arrives: score = score · e^(−Δt/τ) + 1.

> **In one line:** The membrane is a capacitor with leaky resistors in parallel, so it adds up recent inputs and forgets old ones with a time constant τ = R · C.

**Brain → AI bridge:** Leaky integration is the same mathematics as an **exponential moving average**, which the momentum and Adam optimisers use to smooth gradients (Chapter 4, section 4.7). The hidden state of a recurrent network that keeps part of its old value and adds new input is also a leaky integrator (Chapter 4, section 4.17).

## 14.6 The action potential step by step

Most inputs to a neuron make small voltage changes of a fraction of a millivolt to a few millivolts. These are **graded potentials**: bigger inputs give bigger changes, and they fade as they spread and as time passes, just like the RC curve above. If the inputs together push the voltage at the axon's starting point above a **threshold**, usually around −55 mV, something completely different happens. The cell fires an **action potential**, also called a **spike** or a **nerve impulse**: a fast, large, standard-shaped pulse of voltage that travels down the axon without fading.

The spike is made by **voltage-gated** sodium and potassium channels. They open and close because of the voltage itself, which creates a feedback loop.

```text
 voltage
 (mV)
  +40 |            * peak: Na+ channels close (inactivate)
      |           * *
    0 |----------*---*-----------------------------------
      |         *     *     2. DEPOLARISATION: Na+ rushes in
      |        *       *    3. REPOLARISATION: K+ flows out
  -55 |.......*.........*........ threshold ...............
      |      *           *
  -70 |*****              *               ****** rest
      |                    *          ****
  -80 |                     ******  **  4. UNDERSHOOT
      |                           **
      +---------------------------------------------- time
       1. inputs     |<- about 1 to 2 ms ->|<- refractory ->|
          add up
```

1. **Rising to threshold.** Inputs add up, as in the RC circuit, and the voltage climbs from about −70 mV. Each small rise opens a few voltage-gated Na⁺ channels.
2. **Depolarisation** (the inside becomes less negative). Once the threshold is crossed, the feedback runs away: Na⁺ flows in, which raises the voltage, which opens more Na⁺ channels, which lets more Na⁺ in. Within a fraction of a millisecond the voltage shoots up towards E_Na and peaks at around +30 to +40 mV.
3. **Repolarisation** (the voltage returns to negative). Two slower processes stop the rise. The Na⁺ channels **inactivate**: a second gate plugs them shut, and they cannot reopen for a while. At the same time, voltage-gated K⁺ channels open, K⁺ flows out and the voltage falls back.
4. **Undershoot**, or **hyperpolarisation** (more negative than rest). The K⁺ channels close slowly, so for a few milliseconds the voltage dips below rest, towards E_K. Then the leak channels bring it back to about −70 mV.

The whole spike lasts about 1 to 2 ms in a mammal. It is **all-or-none**: once the threshold is crossed, the spike has the same height and shape whatever the strength of the input. This is the tipping bucket again. It does not matter how hard the water was pouring; the bucket tips with the same splash.

### The refractory period

Right after a spike, the cell cannot fire again at once. During the **absolute refractory period**, about 1 ms in mammalian neurons, no input can start a new spike, because the Na⁺ channels are still inactivated. During the **relative refractory period** that follows, a new spike is possible but needs a stronger input, because some Na⁺ channels are still blocked and extra K⁺ channels are still open. The refractory period limits how often a neuron can fire, to a few hundred spikes per second at most, and it stops a spike from turning round and running backwards along the axon.

> **Difference:** **Absolute vs relative refractory period.** The absolute refractory period is a hard lock: for about a millisecond nothing can make the cell fire, because the sodium channels are plugged. The relative refractory period is a soft lock: the cell can fire, but the threshold is effectively higher, so only a strong input succeeds. In software terms, the absolute period is a mutex that is held, and the relative period is a rate limiter that lets through only high-priority requests.

> **Difference:** **Graded potential vs action potential.** A graded potential is small, can be positive or negative, grows with the strength of the input, adds up with others, and fades within millimetres and milliseconds. It lives in the dendrites and the cell body. An action potential is large (about 100 mV from bottom to top), always positive-going, all-or-none, cannot add up with another spike, and travels the whole length of the axon without fading. Graded potentials are the analogue computing part of the neuron; spikes are its digital output.

> **Common mistake:** Thinking that a stronger input makes a bigger spike. It does not. A stronger, longer input makes **more spikes per second**, not taller ones. The information is in how often and when the cell fires. This way of carrying information in the firing rate is called **rate coding**. Neurons also carry information in the exact timing of spikes (**temporal coding**), especially in hearing and touch. If you read a brain recording and look for "large" spikes as a sign of strong input, you will find nothing.

> **Real-world example:** A **hospital** intensive care unit (ICU) has monitors that sound alarms when a patient's heart rate or oxygen level crosses a limit. Too many repeated alarms for the same event tire the staff, a problem known as **alarm fatigue**, and staff may start to ignore them. A monitoring system could copy two ideas from the neuron. First, a threshold with all-or-none output: one clear alarm, not a stream of small warnings. Second, a refractory period: after an alarm for one patient and one signal, the same alarm is held back for a short time unless the reading gets much worse, which is the relative refractory rule. The design must be checked with clinicians, because missing a real second event is far worse than an extra alarm.

> **Real-world example:** **BloodBridge**, a Flutter and NestJS app that matches blood donors to requests within about 10 km, has a 90-day cooldown after each donation. The cooldown is an absolute refractory period: however urgent a new request is, the app never asks a donor who gave blood last month. The app's matching logic is the threshold, the notification is the spike, and the cooldown stops donors from being asked again before their body has recovered.

> **In one line:** When inputs push the voltage past about −55 mV, Na⁺ channels open in a runaway loop and make a 1 to 2 ms all-or-none spike, followed by a refractory pause.

**Brain → AI bridge:** The threshold and all-or-none spike are what the step function of the McCulloch–Pitts neuron copies (Chapter 12, section 12.3). The firing **rate** of a real neuron, which rises with input above a threshold, is what a ReLU or sigmoid activation copies (Chapter 4, section 4.3). The timing of spikes is ignored by standard networks and used by spiking networks (Chapter 17).

## 14.7 The leaky integrate-and-fire neuron

A full model of the spike, with all its channels, is in section 14.8. For many purposes you do not need it. You can keep the RC circuit of section 14.5 and add one rule: when the voltage reaches the threshold, record a spike and reset the voltage. This is the **leaky integrate-and-fire (LIF)** neuron, the simplest model of a spiking cell and the one most spiking neural networks use today.

> **The problem it solved:** In the early 1900s, nobody knew how nerve cells produced their impulses; ion channels would not be described for decades. The French physiologist **Louis Lapicque** studied how much electrical current, for how long, was needed to excite a frog nerve. In 1907 he published a paper treating the nerve membrane as a capacitor with a leak, which fires when its charge passes a threshold. The full "integrate-and-fire" model with a reset was named and developed later by others, but Lapicque's paper is usually cited as its origin. It showed that you can model what a neuron **does** without knowing every detail of **how** it does it.

### Maths card: the LIF neuron

```text
τ · dV/dt = −(V − E_L) + R · I

if V ≥ V_th:   record a spike,  set V = V_reset,  hold for t_ref

firing rate for a steady current (when E_L + R·I > V_th):
rate = 1 / ( t_ref + τ · ln( (V∞ − V_reset) / (V∞ − V_th) ) )
where V∞ = E_L + R · I
```

| Symbol | Meaning in plain words | Typical value |
|---|---|---|
| τ | Membrane time constant (R · C) | 10 ms |
| E_L | Resting (leak) voltage | −70 mV |
| V_th | Threshold: the rim of the tipping bucket | −54 mV |
| V_reset | Voltage right after a spike, slightly below rest to copy the undershoot | −75 mV |
| t_ref | Refractory time, when the neuron ignores input | 2 ms |
| R · I | How far a steady current would push the voltage above rest | 0 to 100 mV |
| V∞ | Where the voltage would settle if there were no threshold | E_L + R · I |

**Worked example.** With R = 100 MΩ and I = 0.3 nA, R · I = 30 mV, so V∞ = −70 + 30 = −40 mV, above the threshold of −54 mV. Charging from −75 mV to −54 mV takes τ · ln((−40 + 75) / (−40 + 54)) = 10 × ln(35 / 14) = 10 × 0.916 ≈ 9.16 ms. Add the 2 ms refractory time and one cycle is 11.16 ms, so the rate is 1000 / 11.16 ≈ 89.6 spikes per second.

The first program feeds the neuron a weak current, then a stronger one, and draws a spike raster: a line of characters where each `|` is a spike.

```python
import numpy as np

# Leaky integrate-and-fire neuron (same R and C as the RC example)
E_L, V_TH, V_RESET = -70.0, -54.0, -75.0   # rest, threshold, reset (mV)
R, TAU, T_REF = 100.0, 10.0, 2.0           # MΩ, ms, refractory time (ms)
DT = 0.1                                    # time step (ms)

def simulate(current_na, t_max=200.0):
    """Return voltage trace and spike times for a current (nA) per time step."""
    n = int(t_max / DT)
    v = np.full(n, E_L)
    spikes = []
    ref_left = 0.0
    for k in range(1, n):
        if ref_left > 0:                       # refractory: hold at reset
            v[k] = V_RESET
            ref_left -= DT
            continue
        dv = (-(v[k - 1] - E_L) + R * current_na[k]) / TAU
        v[k] = v[k - 1] + DT * dv
        if v[k] >= V_TH:                       # threshold crossed: a spike
            spikes.append(k * DT)
            v[k] = V_RESET
            ref_left = T_REF
    return v, spikes

n = int(200 / DT)
i_in = np.zeros(n)
i_in[int(20 / DT):int(80 / DT)] = 0.15     # 0.15 nA: too weak to reach threshold
i_in[int(100 / DT):int(180 / DT)] = 0.25   # 0.25 nA: strong enough

v, spikes = simulate(i_in)
print("spike times (ms):", [round(s, 1) for s in spikes])
print(f"highest voltage during the weak input: {v[int(20/DT):int(80/DT)].max():.1f} mV")

# Spike raster: one character per 3 ms, '|' marks a spike
row = ["."] * 67
for s in spikes:
    row[int(s // 3)] = "|"
print("input  : " + "".join("w" if 20 <= t < 80 else "S" if 100 <= t < 180 else " "
                             for t in range(0, 200, 3)))
print("spikes : " + "".join(row))
```

```text
spike times (ms): [109.3, 123.3, 137.3, 151.3, 165.3, 179.3]
highest voltage during the weak input: -55.0 mV
input  :        wwwwwwwwwwwwwwwwwwww       SSSSSSSSSSSSSSSSSSSSSSSSSS       
spikes : ....................................|....|...|....|....|...|.......
```

During the weak input (marked `w`) the voltage climbs to −55 mV and stops, one millivolt below the threshold, so the neuron stays silent however long the input lasts. During the strong input (`S`) it fires a regular train of spikes, one every 14 ms. Threshold behaviour, regular firing and a refractory pause all come from a dozen lines of code.

The next program measures the firing rate for many steady currents and compares the simulation with the formula from the maths card. This relation between input current and output rate is called the neuron's **f–I curve** (frequency against current).

```python
import numpy as np

E_L, V_TH, V_RESET = -70.0, -54.0, -75.0
R, TAU, T_REF, DT = 100.0, 10.0, 2.0, 0.01

def rate_simulated(i_na, t_max=1000.0):
    """Count spikes in one second of constant input current."""
    v, count, ref_left = E_L, 0, 0.0
    for _ in range(int(t_max / DT)):
        if ref_left > 0:
            ref_left -= DT
            continue
        v += DT * (-(v - E_L) + R * i_na) / TAU
        if v >= V_TH:
            count += 1
            v, ref_left = V_RESET, T_REF
    return count * 1000.0 / t_max      # spikes per second (Hz)

def rate_formula(i_na):
    """Exact LIF rate: time to charge from reset to threshold, plus refractory time."""
    v_inf = E_L + R * i_na             # where the voltage would settle
    if v_inf <= V_TH:
        return 0.0                     # never reaches threshold
    t_charge = TAU * np.log((v_inf - V_RESET) / (v_inf - V_TH))
    return 1000.0 / (T_REF + t_charge)

print(" I (nA)  sim (Hz)  formula (Hz)")
for i_na in (0.10, 0.15, 0.16, 0.17, 0.20, 0.30, 0.50, 1.00, 2.00):
    sim, exact = rate_simulated(i_na), rate_formula(i_na)
    print(f" {i_na:5.2f}   {sim:7.1f}   {exact:9.1f}   " + "#" * int(exact // 10))
```

```text
 I (nA)  sim (Hz)  formula (Hz)
  0.10       0.0         0.0   
  0.15       0.0         0.0   
  0.16       0.0         0.0   
  0.17      30.0        30.4   ###
  0.20      49.0        49.2   ####
  0.30      89.0        89.6   ########
  0.50     147.0       146.8   ##############
  1.00     236.0       236.3   #######################
  2.00     324.0       324.6   ################################
```

Look at the shape of the bar chart. Below about 0.16 nA the rate is exactly zero. Just above it, the rate jumps up quickly. For larger currents it keeps rising but bends over, because the refractory time sets a ceiling of 1 / 2 ms = 500 spikes per second. Zero below a threshold, then rising: this is the shape the ReLU activation function copies. The bend at the top is closer to the saturation of a sigmoid. Section 14.12 puts numbers on how close these copies are.

> **Real-world example:** A ride-hailing app like **Careem** could decide when to turn on surge pricing in an area with LIF logic. Each new ride request adds to a demand score for that area, and the score leaks away as drivers accept trips. When the score crosses a threshold, the app "fires": it raises prices and notifies nearby drivers. Then a refractory period keeps the price steady for a few minutes so that it does not flicker up and down with every request. The leak time constant decides how bursty demand must be to count; a time constant that is too long would surge on a slow but steady day.

> **Looking ahead:** LIF neurons are the default unit in spiking neural network libraries and in neuromorphic chips such as those described in Chapter 17, because they are cheap to compute and need only a few numbers per neuron. Researchers also use richer models that add one or two extra variables, so that a cell can adapt or fire in bursts while staying cheap. Expect more of these "slightly richer" neurons in event-driven chips and in low-power models for sensors. Learn the LIF model well now; most of the others are small extensions of it.

> **In one line:** A leaky integrate-and-fire neuron is an RC circuit plus a rule: when the voltage reaches the threshold, count a spike and reset.

**Brain → AI bridge:** The f–I curve of the LIF neuron is the biological origin of activation functions such as ReLU and sigmoid (Chapter 4, section 4.3). The LIF neuron itself is the building block of spiking neural networks, where the output is a train of spikes instead of one number (Chapter 17).

## 14.8 The Hodgkin–Huxley model

The LIF neuron fakes the spike: it draws a line at the threshold and resets. The **Hodgkin–Huxley (HH) model** builds the spike from the channels themselves. It is a set of four equations that describe how the voltage and three "gates" change together, and it reproduces the shape, threshold, speed and refractory period of a real nerve impulse.

> **The problem it solved:** By the late 1940s scientists knew that the inside of a nerve fibre briefly turns positive during a spike, but not which ions carried the current or how the membrane knew when to start and stop. The obstacle was that voltage and current change each other so fast that you cannot study either one alone. **Alan Hodgkin** and **Andrew Huxley**, working in Cambridge and at the Marine Biological Association laboratory in Plymouth, used a technique called the **voltage clamp**: an electronic feedback circuit holds the membrane voltage at a fixed value and measures the current needed to keep it there. They did this on the **squid giant axon**, a nerve fibre about half a millimetre wide that controls the squid's escape jet, wide enough to thread a wire inside it. By changing the sodium outside, they separated the Na⁺ and K⁺ currents and measured how each switched on and off at every voltage. In 1952 they published their results in five papers in *The Journal of Physiology*, the last of which turned the measurements into equations.

### Gates

Hodgkin and Huxley described each channel as having **gates**, each open with some probability between 0 and 1.

| Gate | Belongs to | Opens when | Speed |
|---|---|---|---|
| m | Na⁺ channel, activation | The voltage rises | Fast (a fraction of a millisecond) |
| h | Na⁺ channel, inactivation | The voltage falls (it closes when the voltage rises) | Slow |
| n | K⁺ channel, activation | The voltage rises | Slow |

A Na⁺ channel conducts only when three m gates and the h gate are all open, so its conductance is proportional to m³·h. A K⁺ channel needs four n gates open, so its conductance is proportional to n⁴. The spike is a race between these gates: m opens fast and lets Na⁺ in; h and n are slower, and when they catch up they shut the Na⁺ current and open the K⁺ current.

### Maths card: the Hodgkin–Huxley equations

```text
C · dV/dt = I_ext − I_Na − I_K − I_L

I_Na = g_Na · m³ · h · (V − E_Na)
I_K  = g_K  · n⁴     · (V − E_K)
I_L  = g_L           · (V − E_L)

dm/dt = α_m(V) · (1 − m) − β_m(V) · m       (same form for h and n)

α_m = 0.1 · (V + 40) / (1 − e^(−(V + 40)/10))   β_m = 4 · e^(−(V + 65)/18)
α_h = 0.07 · e^(−(V + 65)/20)                   β_h = 1 / (1 + e^(−(V + 35)/10))
α_n = 0.01 · (V + 55) / (1 − e^(−(V + 55)/10))  β_n = 0.125 · e^(−(V + 65)/80)
```

| Symbol | Meaning in plain words | Value (squid axon, 6.3 °C) |
|---|---|---|
| V | Membrane voltage, in mV | Rest at −65 mV |
| C | Membrane capacitance per cm² | 1 µF/cm² |
| I_ext | Current injected by the experimenter, per cm² | 10 µA/cm² for 1 ms |
| g_Na | Maximum Na⁺ conductance, with every channel open | 120 mS/cm² |
| g_K | Maximum K⁺ conductance | 36 mS/cm² |
| g_L | Leak conductance | 0.3 mS/cm² |
| E_Na, E_K | Equilibrium voltages for Na⁺ and K⁺ in squid | +50 mV and −77 mV |
| E_L | Leak equilibrium voltage, chosen so the cell rests at −65 mV | −54.387 mV |
| m, h, n | Share of open gates, between 0 and 1 | At rest about 0.05, 0.60 and 0.32 |
| α, β | Opening and closing rates of a gate at voltage V, per ms | See formulas above |

These are the standard 1952 values written in the modern convention used by simulators such as NEURON: voltage is inside minus outside, and the cell rests at −65 mV. The original paper measured voltage as the change from rest with the opposite sign, so it lists E_Na = −115 mV, E_K = +12 mV and E_L = −10.613 mV. Add −65 mV and flip the sign, and you get +50, −77 and −54.387 mV. The rates are for the squid's cold sea water temperature, 6.3 °C. Warmer cells have faster gates.

**Worked example.** At rest, V = −65 mV and the gates are m ≈ 0.053, h ≈ 0.596 and n ≈ 0.318. The Na⁺ conductance is 120 × 0.053³ × 0.596 ≈ 0.0106 mS/cm², and the K⁺ conductance is 36 × 0.318⁴ ≈ 0.367 mS/cm², so at rest K⁺ channels are about 35 times more open than Na⁺ channels. The currents are I_Na = 0.0106 × (−65 − 50) ≈ −1.22, I_K = 0.367 × (−65 + 77) ≈ +4.40 and I_L = 0.3 × (−65 + 54.387) ≈ −3.18 µA/cm². They add up to almost exactly zero, which is why the voltage stays at rest. A negative current here means positive charge flowing **into** the cell.

The program below solves the four equations with Euler's method and a step of 0.01 ms, applies one 1 ms pulse of current at t = 5 ms, and prints the voltage and the three gates every half millisecond. Save it as `hh.py`; the next two programs import it.

```python
import numpy as np

# Hodgkin-Huxley (1952) squid axon, modern sign convention, rest near -65 mV
C_M = 1.0                                  # membrane capacitance, µF/cm²
G_NA, G_K, G_L = 120.0, 36.0, 0.3          # maximum conductances, mS/cm²
E_NA, E_K, E_L = 50.0, -77.0, -54.387      # reversal voltages, mV

# Opening (alpha) and closing (beta) rates per ms, at the original 6.3 °C
def a_m(v): return 0.1 * (v + 40.0) / (1.0 - np.exp(-(v + 40.0) / 10.0))
def b_m(v): return 4.0 * np.exp(-(v + 65.0) / 18.0)
def a_h(v): return 0.07 * np.exp(-(v + 65.0) / 20.0)
def b_h(v): return 1.0 / (1.0 + np.exp(-(v + 35.0) / 10.0))
def a_n(v): return 0.01 * (v + 55.0) / (1.0 - np.exp(-(v + 55.0) / 10.0))
def b_n(v): return 0.125 * np.exp(-(v + 65.0) / 80.0)

def run(pulses, t_max=25.0, dt=0.01):
    """pulses: list of (start ms, width ms, current µA/cm²). Returns t, V, m, h, n."""
    t = np.arange(0.0, t_max, dt)
    i_ext = np.zeros_like(t)
    for start, width, amp in pulses:
        i_ext[(t >= start) & (t < start + width)] += amp
    v, m, h, n = (np.empty_like(t) for _ in range(4))
    v[0] = -65.0
    # Start each gate at its resting value: alpha / (alpha + beta)
    m[0] = a_m(v[0]) / (a_m(v[0]) + b_m(v[0]))
    h[0] = a_h(v[0]) / (a_h(v[0]) + b_h(v[0]))
    n[0] = a_n(v[0]) / (a_n(v[0]) + b_n(v[0]))
    for k in range(1, len(t)):
        vk, mk, hk, nk = v[k - 1], m[k - 1], h[k - 1], n[k - 1]
        i_na = G_NA * mk ** 3 * hk * (vk - E_NA)   # sodium current
        i_k = G_K * nk ** 4 * (vk - E_K)           # potassium current
        i_l = G_L * (vk - E_L)                     # leak current
        v[k] = vk + dt * (i_ext[k - 1] - i_na - i_k - i_l) / C_M
        m[k] = mk + dt * (a_m(vk) * (1 - mk) - b_m(vk) * mk)
        h[k] = hk + dt * (a_h(vk) * (1 - hk) - b_h(vk) * hk)
        n[k] = nk + dt * (a_n(vk) * (1 - nk) - b_n(vk) * nk)
    return t, v, m, h, n

if __name__ == "__main__":
    t, v, m, h, n = run([(5.0, 1.0, 10.0)])       # one 1 ms pulse at t = 5 ms
    k_peak = int(np.argmax(v))
    print(f"resting gates: m={m[0]:.3f} h={h[0]:.3f} n={n[0]:.3f}")
    print(f"peak {v[k_peak]:.1f} mV at t={t[k_peak]:.2f} ms;"
          f" lowest after it {v[k_peak:].min():.1f} mV")
    print()
    print("  t ms     V mV     m     h     n   voltage (-80 mV to +50 mV)")
    for ms in np.arange(4.5, 14.5, 0.5):
        k = int(round(ms / 0.01))
        col = int(round((v[k] + 80.0) / 130.0 * 30))      # 0 to 30 characters
        print(f"{ms:5.1f}  {v[k]:7.1f}  {m[k]:.2f}  {h[k]:.2f}  {n[k]:.2f}  |{' ' * col}*")
```

```text
resting gates: m=0.053 h=0.596 n=0.318
peak 39.3 mV at t=7.53 ms; lowest after it -76.2 mV

  t ms     V mV     m     h     n   voltage (-80 mV to +50 mV)
  4.5    -65.0  0.05  0.60  0.32  |   *
  5.0    -65.0  0.05  0.60  0.32  |   *
  5.5    -60.5  0.07  0.59  0.32  |    *
  6.0    -56.0  0.11  0.58  0.33  |      *
  6.5    -53.4  0.15  0.55  0.35  |      *
  7.0    -41.5  0.25  0.51  0.37  |         *
  7.5     39.0  0.88  0.34  0.50  |                           *
  8.0     22.0  0.99  0.21  0.67  |                        *
  8.5     -3.8  0.98  0.13  0.74  |                  *
  9.0    -27.0  0.91  0.09  0.77  |            *
  9.5    -52.2  0.62  0.08  0.76  |      *
 10.0    -75.4  0.07  0.11  0.72  | *
 10.5    -76.2  0.01  0.16  0.67  | *
 11.0    -75.9  0.01  0.21  0.63  | *
 11.5    -75.7  0.01  0.26  0.59  | *
 12.0    -75.4  0.01  0.30  0.56  | *
 12.5    -75.0  0.02  0.33  0.53  | *
 13.0    -74.6  0.02  0.37  0.50  | *
 13.5    -74.2  0.02  0.40  0.47  | *
 14.0    -73.7  0.02  0.43  0.45  | *
```

Read the table from top to bottom and you can watch the gates race. The pulse lifts the voltage to about −53 mV. Between 7.0 and 7.5 ms, m jumps from 0.25 to 0.88, Na⁺ floods in and the voltage leaps to +39 mV, close to E_Na. Meanwhile h falls from 0.60 to 0.08 (the Na⁺ channels are being plugged) and n rises from 0.32 to 0.77 (the K⁺ channels are opening). By 10 ms the voltage has dropped to −76 mV, close to E_K: this is the undershoot. Then h slowly reopens and n slowly closes, and the cell drifts back to rest. Nobody programmed a threshold or a reset. They come out of the equations.

The next program tests two properties you met in section 14.6: the all-or-none rule and the refractory period.

```python
from hh import run      # the hh.py file from the previous listing

# 1. All or nothing: make the 1 ms pulse a little stronger each time
print("pulse (µA/cm²)  peak voltage (mV)")
for amp in (2.0, 4.0, 6.0, 7.0, 8.0, 15.0, 40.0):
    t, v, m, h, n = run([(5.0, 1.0, amp)])
    print(f"{amp:8.1f}        {v.max():7.1f}")

# 2. Refractory period: a second pulse at different delays after the first
def second_spike(delay, amp):
    t, v, m, h, n = run([(5.0, 1.0, 10.0), (5.0 + delay, 1.0, amp)], t_max=50.0)
    window = (t >= 6.0 + delay) & (t < 15.0 + delay)   # just after the 2nd pulse
    return "spike" if v[window].max() > 0 else "-"

print()
print("delay (ms)   2nd pulse 10 µA/cm²   2nd pulse 40 µA/cm²")
for delay in (4.0, 6.0, 8.0, 10.0, 12.0, 16.0, 20.0):
    print(f"{delay:6.1f}       {second_spike(delay, 10.0):>10}"
          f"            {second_spike(delay, 40.0):>10}")
```

```text
pulse (µA/cm²)  peak voltage (mV)
     2.0          -63.4
     4.0          -61.7
     6.0          -59.9
     7.0           35.3
     8.0           38.1
    15.0           40.3
    40.0           41.6

delay (ms)   2nd pulse 10 µA/cm²   2nd pulse 40 µA/cm²
   4.0                -                     -
   6.0                -                     -
   8.0                -                     -
  10.0                -                 spike
  12.0                -                 spike
  16.0            spike                 spike
  20.0            spike                 spike
```

The first table shows the all-or-none rule. Pulses of 2, 4 and 6 µA/cm² give small bumps of a few millivolts. Somewhere between 6 and 7 µA/cm² the response jumps to a full spike, and a pulse six times stronger makes a spike only a few millivolts taller. The second table shows the refractory period. For 8 ms after the first pulse, even a pulse four times stronger fails. At 10 and 12 ms, the strong pulse works but the normal one does not: that is the relative refractory period. After about 16 ms both work. The squid's cold axon recovers slowly; a mammalian neuron at body temperature recovers several times faster.

> **Common mistake:** Using a time step that is too large. The HH equations are **stiff**: the m gate changes much faster than the others, and Euler's method becomes unstable if a step is too long compared with the fastest change. The short program below runs the same spike with four step sizes.

```python
import numpy as np
from hh import run

np.seterr(all="ignore")                     # let the bad step size overflow quietly
for dt in (0.001, 0.01, 0.05, 0.1):
    t, v, m, h, n = run([(5.0, 1.0, 10.0)], dt=dt)
    print(f"dt = {dt:5.3f} ms  ->  peak = {np.nanmax(v):.4g} mV")
```

```text
dt = 0.001 ms  ->  peak = 39.1 mV
dt = 0.010 ms  ->  peak = 39.33 mV
dt = 0.050 ms  ->  peak = 40.32 mV
dt = 0.100 ms  ->  peak = 4.089e+19 mV
```

At 0.05 ms the peak is already 1 mV off. At 0.1 ms, which worked perfectly for the RC circuit, the simulation explodes to a nonsense value. Always halve the step and check that the answer does not change. For serious work, use a solver that picks its own step, such as `scipy.integrate.solve_ivp`. The same rule applies to training neural networks: a learning rate that is too large makes the loss explode (Chapter 4, section 4.8).

> **From the past:** Hodgkin and Huxley had their equations and constants settled by March 1951 and planned to solve them on EDSAC, the University of Cambridge's early stored-program computer. EDSAC was going to be out of service for months for an upgrade, so Huxley solved the equations by hand on a mechanical desk calculator, a Brunsviga, turning its crank for each small step in time. Hodgkin later wrote that calculating the travelling action potential took Huxley about three weeks. The computed spike matched the measured one closely, including its speed along the axon. In 1963 Hodgkin and Huxley shared the Nobel Prize in Physiology or Medicine with **John Eccles**, who had studied synapses. Their model became the template for almost every later model of a neuron. The lesson for engineers: a model built from careful measurements of the parts can predict the behaviour of the whole. The program above does Huxley's three weeks of work in under a second.

> **Difference:** **Leaky integrate-and-fire vs Hodgkin–Huxley.** The LIF neuron has one variable (V), a hand-set threshold and a reset rule. It runs fast, has few parameters and is good for large networks, but it cannot explain the shape of a spike or why a threshold exists. The HH model has four variables (V, m, h, n) and no threshold rule at all: the spike, the threshold and the refractory period emerge from the channel equations. It is accurate and explains mechanisms, but it costs many more operations per neuron and needs a small time step. Use LIF to study what networks of neurons compute; use HH-style models to study how one neuron, a drug or a disease changes the spike.

> **Looking ahead:** Detailed neuron models based on the HH approach, with dozens of channel types and full dendritic trees, are used to build digital models of small pieces of brain tissue. Researchers have also trained deep networks to imitate such detailed models, which gives a way to measure how much computing one real neuron does. Expect these "how complex is one neuron?" studies to shape the design of future artificial neurons. To follow this work, learn to use ODE solvers in SciPy and to fit model parameters to data.

> **In one line:** The Hodgkin–Huxley model builds the spike from three gates that open and close at different speeds, and it predicts the threshold, shape and refractory period without being told about any of them.

**Brain → AI bridge:** The HH model is what an artificial neuron leaves out. A standard artificial neuron replaces all four equations with one function call, such as ReLU (Chapter 4, section 4.3). The gates inside the model have a loose parallel in the gates of an LSTM, which also use sigmoid "valves" between 0 and 1 to decide what passes (Chapter 4, section 4.17).

## 14.9 Myelin and fast signals

A spike does not travel like electricity in a copper wire. It is regenerated again and again. Na⁺ flowing in at one point spreads a little way inside the axon, raises the voltage of the next patch of membrane above threshold, and that patch fires its own spike. The refractory period behind the spike stops it from going backwards. The result is a wave that moves at a steady speed without fading, like a line of falling dominoes.

Regenerating the spike at every point is slow. In a thin bare axon the signal moves at about 1 m/s or less. There are two ways to go faster. One is to make the axon thicker, which lowers its internal resistance. The squid did this, and its giant axon reaches about 20 m/s. The other is **myelin**.

**Myelin** is a fatty sheath that glial cells wrap many times around an axon, like tape around a cable. It insulates the axon and lowers its capacitance, so current spreads much further inside before leaking out. Every millimetre or so the myelin has a gap, a **node of Ranvier**, packed with Na⁺ channels. The spike is regenerated only at the nodes and seems to jump from one to the next. This is **saltatory conduction**, from the Latin word *saltare*, to jump. In the fastest human fibres, signals reach up to about 120 m/s.

```text
   unmyelinated: the spike is rebuilt at every point
   >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>   about 1 m/s

   myelinated: the spike jumps from node to node
   [=====]-[=====]-[=====]-[=====]-[=====]-     up to about 120 m/s
          ^       ^       ^       ^       ^
          nodes of Ranvier (bare gaps with Na+ channels)
```

> **From the past:** In 1850 the German physicist and physician **Hermann von Helmholtz** measured the speed of a nerve signal for the first time. Many scientists of the time, including his own teacher Johannes Müller, thought nerve signals were too fast ever to measure. Helmholtz stimulated the nerve of a frog's leg muscle at two points at different distances from the muscle, and timed the twitch for each with a recording device he built. The difference in delay, divided by the difference in distance, gave a speed of only a few tens of metres per second, often quoted as about 27 m/s, slower than a fast train. The lesson for engineers: a "known" fact that is never measured can be wrong by many orders of magnitude. Measure latency; do not assume it.

The next program compares how long a signal takes to travel one metre, about the length of a nerve from the spinal cord to a foot, and how thick an axon would need to be for 100 m/s with and without myelin.

```python
distance_m = 1.0   # about the length of a nerve from the spinal cord to a foot

speeds = {                       # rough, typical values in metres per second
    "thin unmyelinated fibre (pain)": 1.0,
    "squid giant axon": 20.0,
    "frog nerve (Helmholtz, 1850)": 27.0,
    "fast myelinated human fibre": 120.0,
    "electrical signal in copper": 2.0e8,
}
for name, v in speeds.items():
    print(f"{name:32} {v:>11,.0f} m/s  ->  {distance_m / v * 1000:12.6f} ms")

# How thick must an axon be to reach 100 m/s?
# Unmyelinated: speed grows with the square root of diameter (scaled from squid).
# Myelinated: roughly 6 m/s per micrometre of diameter (a common rule of thumb).
target = 100.0
d_unmyelinated_mm = 0.5 * (target / 20.0) ** 2
d_myelinated_um = target / 6.0
print()
print(f"unmyelinated axon for {target:.0f} m/s: about {d_unmyelinated_mm:.1f} mm wide")
print(f"myelinated axon for {target:.0f} m/s  : about {d_myelinated_um:.0f} µm wide")
print(f"space saved: about {d_unmyelinated_mm * 1000 / d_myelinated_um:.0f} times thinner")
```

```text
thin unmyelinated fibre (pain)             1 m/s  ->   1000.000000 ms
squid giant axon                          20 m/s  ->     50.000000 ms
frog nerve (Helmholtz, 1850)              27 m/s  ->     37.037037 ms
fast myelinated human fibre              120 m/s  ->      8.333333 ms
electrical signal in copper      200,000,000 m/s  ->      0.000005 ms

unmyelinated axon for 100 m/s: about 12.5 mm wide
myelinated axon for 100 m/s  : about 17 µm wide
space saved: about 750 times thinner
```

The first table shows that even the fastest nerve is millions of times slower than a signal in a copper cable, so the brain must be designed around delays of milliseconds. The second part shows why myelin matters so much. Without it, a 100 m/s axon would need to be over a centimetre thick, and your spinal cord would be wider than your body. With myelin, the same speed needs a fibre about 17 micrometres across, roughly 750 times thinner. These are rough rules of thumb, but the gap between them is real.

> **Difference:** **Myelinated vs unmyelinated axons.** An unmyelinated axon regenerates the spike at every point along its length, so it is slow (about 0.5 to 2 m/s for thin fibres) but cheap to build. A myelinated axon regenerates it only at the nodes, so it is fast (tens of metres per second, up to about 120 m/s) and uses less energy per spike, because ions cross the membrane only at the nodes. Slow pain signals, such as the dull ache after a burn, travel on thin unmyelinated fibres; the sharp first pain and the sense of your limb's position use fast myelinated ones.

> **Common mistake:** Saying that nerve signals travel "at the speed of electricity" or "at the speed of light". They travel at about 1 to 120 m/s, because each step is a chemical-electrical process of channels opening. When myelin is damaged, as in the disease **multiple sclerosis**, where the immune system attacks the myelin in the brain and spinal cord, signals slow down or fail, which causes weakness, numbness and problems with vision.

> **Real-world example:** An online store like **Daraz** has a few paths that must be very fast, such as showing search results and adding an item to the cart, and many that can be slow, such as building a monthly sales report. The nervous system's answer is to myelinate only the axons where speed matters, because myelin costs space and building effort. The store could do the same: put caching, a content delivery network and precomputed indexes on the hot paths, and leave the cold paths on cheaper, slower infrastructure (Volume 1, Chapter 36, Modern Databases I, covers Redis caching). Measure the real delay on each path first, as Helmholtz did, before spending money to make it faster.

> **Looking ahead:** Myelin was long thought to be fixed after childhood, but studies now show that the brain keeps adjusting myelin in adults, and that practising a skill can change it. **Theory, not fact:** one leading theory is that tuning myelin, and so tuning signal delays, is a form of learning alongside changes in synapses. Expect more work on how timing between brain regions is tuned, and on artificial networks that learn delays as well as weights. Learn the basics of spiking networks in Chapter 17 to follow it.

> **In one line:** Myelin insulates the axon so the spike jumps from node to node, which makes signals up to about 120 m/s in a fibre hundreds of times thinner than a bare one.

**Brain → AI bridge:** Standard artificial networks have no travel time: a value moves from layer to layer instantly. Spiking neural networks and neuromorphic chips can include delays (Chapter 17). The trade-off between speed, space and energy that myelin solves is the same one chip designers face when they place memory close to compute (Chapter 16).

## 14.10 The synapse: how a signal crosses the gap

When a spike reaches the end of an axon, it must pass to the next neuron. Most of the time the two cells do not touch. They are separated by a gap of about 20 nanometres, the **synaptic cleft**. The signal crosses it as a chemical.

> **From the past:** In 1921 the German pharmacologist **Otto Loewi**, working in Graz, Austria, settled a long argument about whether nerves talk to organs with electricity or with chemicals. He later said the idea for the experiment came to him in a dream. He took two frog hearts, kept beating in a salt solution. In the first heart he stimulated the **vagus nerve**, which slows the heartbeat, and then moved some of the fluid around that heart onto the second heart. The second heart slowed down too, although no nerve had touched it. A chemical released by the nerve had carried the message. Loewi called it *Vagusstoff* ("vagus substance"); it was later identified as **acetylcholine**. In 1936 Loewi shared the Nobel Prize in Physiology or Medicine with the British scientist **Henry Dale** for their discoveries about chemical transmission of nerve impulses. The lesson: a simple, clean experiment with a clear yes or no answer can end years of debate.

### A chemical synapse, step by step

```text
   PRESYNAPTIC axon terminal
   +-------------------------------------+
   |  1. spike arrives                   |
   |  2. Ca2+ channels open, Ca2+ in     |
   |  3. vesicles (o) fuse and release   |
   |     transmitter (.)                 |
   |        o    o     o                 |
   +--------\---|-----/------------------+
             .  .  .  .    SYNAPTIC CLEFT (about 20 nm)
   +--------[R]-[R]--[R]-----------------+
   |  4. transmitter binds receptors [R] |
   |  5. channels open: ions flow, small |
   |     voltage change (EPSP or IPSP)   |
   |  6. transmitter removed: taken back |
   |     up, broken down or drifts away  |
   +-------------------------------------+
   POSTSYNAPTIC dendrite
```

1. The spike arrives at the axon terminal.
2. The voltage opens Ca²⁺ channels. Calcium, which is almost absent inside the cell (section 14.4), rushes in.
3. Calcium triggers **synaptic vesicles**, tiny bubbles full of **neurotransmitter** molecules, to fuse with the membrane and empty their contents into the cleft.
4. The neurotransmitter spreads across the gap and binds to **receptors**, proteins on the postsynaptic membrane.
5. Many receptors are channels themselves. They open and let ions flow, which changes the postsynaptic voltage a little. If the change pushes the cell towards firing, it is an **excitatory postsynaptic potential** (EPSP). If it holds the cell back, it is an **inhibitory postsynaptic potential** (IPSP).
6. The transmitter is cleared quickly: pumped back into the terminal (**reuptake**), broken down by an enzyme, or taken up by astrocytes. This keeps each signal short.

The whole process takes about half a millisecond to a few milliseconds. It is also unreliable: at many synapses a spike releases transmitter only some of the time.

The **strength** of a synapse is how big a voltage change it causes in the postsynaptic cell. It depends on how much transmitter is released, how likely release is, and how many receptors are waiting. Synapses can become stronger or weaker with use. That change, called **synaptic plasticity**, is how the brain learns, and it is the subject of Chapter 15.

> **Difference:** **Chemical vs electrical synapses.** A chemical synapse has a gap and uses a neurotransmitter. It is slower (about 0.5 ms or more), works in one direction, can turn an excitatory signal into an inhibitory one depending on the receptor, can amplify, and can change its strength, so it is where learning happens. An **electrical synapse** connects two cells directly through **gap junctions**, protein tunnels that let ions flow straight from one cell into the other. It is almost instant, usually works in both directions and is good for making groups of cells fire in step, for example in some networks of inhibitory interneurons and in the retina. It is much harder to tune, so most learning happens at chemical synapses.

The program below builds a LIF neuron with 100 input synapses: 80 excitatory and 20 inhibitory. Each input fires at random times, as real inputs do. Each arriving spike adds its synaptic weight to an input current that fades over about 5 ms. The program measures the output rate as you change the inputs and the weights, and finally makes each synapse release only half the time.

```python
import numpy as np

rng = np.random.default_rng(42)
DT, T_MAX = 0.1, 1000.0                        # ms
steps = int(T_MAX / DT)
E_L, V_TH, V_RESET, TAU_M, TAU_SYN = -70.0, -54.0, -75.0, 10.0, 5.0

def poisson_spikes(rate_hz, n):
    """n input neurons, each firing at random with the given average rate."""
    return rng.random((n, steps)) < rate_hz * DT / 1000.0

def run(weights, inputs, p_release=1.0):
    """weights in mV per spike: + excitatory (glutamate), - inhibitory (GABA)."""
    v, syn, out = E_L, 0.0, 0
    for k in range(steps):
        arrived = inputs[:, k]
        released = arrived & (rng.random(len(weights)) < p_release)
        syn += np.sum(weights * released)       # each released spike adds its weight
        syn -= DT * syn / TAU_SYN               # synaptic input fades over ~5 ms
        v += DT * (-(v - E_L) + syn) / TAU_M    # leaky integration in the cell body
        if v >= V_TH:
            out += 1
            v = V_RESET
    return out                                  # spikes in one second = rate in Hz

exc = poisson_spikes(10, 80)                    # 80 excitatory inputs at 10 Hz
inh = poisson_spikes(20, 20)                    # 20 inhibitory inputs at 20 Hz
both = np.vstack([exc, inh])

w_exc = np.full(80, 5.0)                        # +5 (excitatory)
w_inh = np.full(20, -10.0)                      # -10 (inhibitory)

print("excitation only          :", run(w_exc, exc), "Hz")
print("excitation + inhibition  :", run(np.concatenate([w_exc, w_inh]), both), "Hz")
print("stronger excitatory w=1.5:", run(np.concatenate([w_exc * 1.5, w_inh]), both), "Hz")
print("release probability 0.5  :", run(np.concatenate([w_exc * 1.5, w_inh]), both, 0.5), "Hz")
```

```text
excitation only          : 48 Hz
excitation + inhibition  : 1 Hz
stronger excitatory w=1.5: 20 Hz
release probability 0.5  : 6 Hz
```

The neuron fires at 48 Hz with excitation alone. Adding 20 inhibitory inputs nearly silences it. Making the excitatory weights 50% stronger brings it back to 20 Hz, and halving the reliability of release cuts it to 6 Hz. Inputs, signed weights, a sum and a threshold: this is the artificial neuron, built from biological parts.

> **Real-world example:** A university **LMS** could raise an early warning when a student is at risk of failing a course. Some signals push towards an alert, like excitatory synapses: missed classes, late assignments and low quiz scores. Others hold it back, like inhibitory synapses: regular logins, forum posts and office-hours visits. Each signal gets a weight, the weighted sum is compared with a threshold, and recent activity counts more than old activity because of a leak. The weights should be learned from past students' records (Chapter 3) and checked for fairness, and the alert should go to a tutor who can help, not straight to the student as a verdict.

> **In one line:** At a chemical synapse a spike releases a neurotransmitter that crosses a 20 nm gap and opens channels in the next cell, with a strength that can change.

**Brain → AI bridge:** The synapse strength is the **weight** of an artificial neuron (Chapter 4, section 4.2), and excitatory and inhibitory synapses are positive and negative weights. Unreliable release has a loose parallel in **dropout**, which randomly turns off units during training (Chapter 4, section 4.9). How weights change is the topic of Chapter 15.

## 14.11 Neurotransmitters: the brain's chemical messages

A **neurotransmitter** is a chemical that a neuron releases at a synapse to signal the next cell. There are dozens, but six cover most of what you will read about.

| Neurotransmitter | Main effect | Known roles (simplified) |
|---|---|---|
| Glutamate | Excitatory | The main "go" signal of the brain; most fast excitatory synapses; central to learning (Chapter 15) |
| GABA (gamma-aminobutyric acid) | Inhibitory | The main "stop" signal of the brain; keeps activity in balance; many anti-anxiety and sleep drugs make GABA receptors stronger |
| Acetylcholine | Excitatory at muscles, mixed in the brain | Makes skeletal muscles contract; in the brain linked to attention and memory; Loewi's *Vagusstoff* |
| Dopamine | Neuromodulator | Movement, motivation and learning from reward; loss of dopamine neurons causes the movement problems of Parkinson's disease |
| Serotonin | Neuromodulator | Mood, sleep, appetite and impulse control; many antidepressants block its reuptake |
| Noradrenaline (norepinephrine) | Neuromodulator | Alertness, arousal and the "fight or flight" response |

Glutamate and GABA are **fast transmitters**: they open ion channels directly and change the voltage within a millisecond or two. Dopamine, serotonin and noradrenaline act mostly as **neuromodulators**. They are released by small groups of neurons deep in the brain whose axons spread widely, and they usually bind to slower receptors that change the cell's chemistry. Instead of saying "fire now", they change **how** many cells respond and learn for seconds to minutes.

A rule of thumb called **Dale's principle** says that a neuron releases the same transmitters at all of its synapses. In practice this means most neurons are either excitatory or inhibitory, never both. An artificial neuron is not bound by this: one unit can have positive weights onto some units and negative weights onto others.

> **Difference:** **Fast neurotransmitter vs neuromodulator.** A fast transmitter, such as glutamate or GABA, works point to point: one terminal, one small patch of the next cell, an effect within milliseconds. It carries the content of the computation. A neuromodulator, such as dopamine or serotonin, works more like a broadcast: a few cells spray it over large areas, and its slower effects change gain, mood, attention and the rate of learning. In a software system, fast transmitters are the messages between services; neuromodulators are the configuration flags that change how every service behaves.

> **Common mistake:** Calling dopamine "the pleasure chemical". Experiments show that dopamine neurons respond most strongly to **unexpected** rewards and to cues that predict reward, and dip when an expected reward does not arrive. Dopamine is closer to a teaching signal, "this was better or worse than predicted", than to pleasure itself. Chapter 15 shows how this signal matches the **reward prediction error** of reinforcement learning.

> **Looking ahead:** Most AI models have one kind of signal and one global learning rate schedule. Some research adds a second, slower signal that changes learning or gain across many units at once, inspired by neuromodulators. Expect more of this in reinforcement learning and in systems that must keep learning after deployment without forgetting old skills. To be ready, learn how reward signals drive learning in Chapter 15 and how learning-rate schedules work in Chapter 4, section 4.8.

> **In one line:** Glutamate says go, GABA says stop, and slow modulators such as dopamine, serotonin and noradrenaline change how the whole network responds and learns.

**Brain → AI bridge:** Excitatory and inhibitory transmitters correspond to positive and negative weights (Chapter 4, section 4.2). Neuromodulators correspond, roughly, to global settings such as the learning rate (Chapter 4, section 4.8) and to the reward signal in reinforcement learning (Chapter 15).

## 14.12 Putting it all together: from a living neuron to an artificial one

You now have every piece. Let us connect them to the artificial neuron of Chapter 4: y = f(w · x + b).

```text
   LIVING NEURON                         ARTIFICIAL NEURON
   input spike rates of other cells  ->  inputs x1, x2, x3
   synapse strengths (+ exc, - inh)  ->  weights w1, w2, w3
   dendrites and soma add currents   ->  weighted sum  w · x
   distance from rest to threshold   ->  bias b
   f-I curve of the cell             ->  activation function f
   output firing rate                ->  output y
```

The program below takes three input neurons, each described by its firing rate, and joins them through synaptic weights to the LIF neuron of section 14.7, using the exact rate formula. It then builds a ReLU neuron with the same threshold and a gain fitted to the LIF curve, and compares the two on six input patterns.

```python
import numpy as np

E_L, V_TH, V_RESET, R, TAU, T_REF = -70.0, -54.0, -75.0, 100.0, 10.0, 2.0

def lif_rate(i_na):
    """Firing rate (Hz) of the LIF neuron for a steady input current (nA)."""
    v_inf = E_L + R * i_na
    if v_inf <= V_TH:
        return 0.0
    return 1000.0 / (T_REF + TAU * np.log((v_inf - V_RESET) / (v_inf - V_TH)))

# Step 1: a ReLU neuron, rate = gain * relu(I - i0). The bias i0 is the
# threshold current; the gain is fitted (least squares) between i0 and 0.6 nA.
i0 = (V_TH - E_L) / R                          # 0.16 nA just reaches threshold
x = np.linspace(i0, 0.6, 45) - i0
y = np.array([lif_rate(i0 + xi) for xi in x])
gain = float(x @ y / (x @ x))
print(f"fitted ReLU: rate = {gain:.0f} * relu(I - {i0:.2f})")

def relu_rate(i_na):
    return gain * max(0.0, i_na - i0)

# Step 2: three input neurons with firing rates, synaptic weights in nA per Hz
w = np.array([0.004, 0.003, -0.003])     # the third input is inhibitory
patterns = {"calm": [5, 5, 5], "mixed": [40, 10, 0], "near threshold": [40, 20, 5],
            "busy": [80, 60, 20], "inhibited": [80, 60, 90], "very busy": [150, 100, 0]}

print()
print("pattern          I (nA)   LIF neuron   ReLU neuron")
for name, rates in patterns.items():
    i_total = float(w @ np.array(rates))      # weighted sum, like dendrites into the soma
    print(f"{name:15} {i_total:7.3f}  {lif_rate(i_total):8.1f} Hz  {relu_rate(i_total):8.1f} Hz")
```

```text
fitted ReLU: rate = 450 * relu(I - 0.16)

pattern          I (nA)   LIF neuron   ReLU neuron
calm              0.020       0.0 Hz       0.0 Hz
mixed             0.190      43.9 Hz      13.5 Hz
near threshold    0.205      51.7 Hz      20.3 Hz
busy              0.440     131.6 Hz     126.0 Hz
inhibited         0.230      63.0 Hz      31.5 Hz
very busy         0.900     222.3 Hz     333.0 Hz
```

The ReLU neuron gets the big picture right. Weak input gives zero. Inhibition lowers the output. The "busy" pattern gives almost the same answer, 126 Hz against 132 Hz. It is wrong in two places. Just above the threshold, the LIF neuron already fires at about 44 Hz for the "mixed" pattern while the ReLU gives 13.5 Hz, and for very strong input the LIF neuron saturates because of its refractory time while the ReLU keeps climbing. And this is only a comparison of **rates**. The real neuron also produces spikes at exact times, uses energy only when it fires, adapts when the input stays on and changes its weights as it learns. A standard artificial neuron does none of these things.

> **Difference:** **Biological neuron vs artificial neuron.** A biological neuron receives spikes, sums them in time with a leak, fires all-or-none spikes, follows Dale's principle, has noisy synapses, uses energy only when active and learns with local rules at each synapse. An artificial neuron receives real numbers, sums them instantly, outputs one real number per input, can have weights of both signs, is exact and repeatable, computes on every input and learns by backpropagation of a global error (Chapter 4, section 4.6). The artificial neuron is a model of the **average firing rate** of a real neuron, not of the neuron itself.

> **Real-world example:** **ScamShield AI**, a Flutter app with a FastAPI backend that flags scam messages, decides whether to warn the user about an incoming SMS. Treat its final decision as one neuron: features such as "contains a link", "asks for an OTP" and "sender is a saved contact" are inputs, the first two with positive weights and the third with a negative, inhibitory weight. A ReLU or sigmoid turns the sum into a score, and a threshold turns the score into an all-or-none warning. Adding a refractory period, so that the user is warned once per conversation rather than on every message, copies one more trick from the neuron and reduces warning fatigue.

> **In one line:** An artificial neuron is a model of a real neuron's firing rate: weights for synapses, a sum for the dendrites and soma, a bias for the threshold and an activation function for the f–I curve.

**Brain → AI bridge:** This section is the direct link to Chapter 4, sections 4.2 and 4.3. The parts the artificial neuron drops, spike timing, energy use and local learning, are the starting points of Chapters 15, 16 and 17.

## 14.13 Brain → AI bridge

| Brain idea | AI counterpart | How close the match really is | Chapter |
|---|---|---|---|
| Dendrites collect inputs | Inputs x of a neuron | Close in role; real dendrites also compute on their own | 4, 16 |
| Synapse strength | Weight w | Close; real weights are noisy and follow Dale's principle | 4, 15 |
| Excitatory and inhibitory synapses | Positive and negative weights | Close in effect; one real neuron is usually only one sign | 4 |
| Resting potential and threshold | Bias b | Loose; the bias is one number, the real threshold changes with recent activity | 4 |
| f–I curve (firing rate vs input) | Activation function such as ReLU or sigmoid | Fair above threshold; misses the jump at threshold and real saturation | 4 |
| All-or-none spike | Step function of the McCulloch–Pitts neuron | Close in idea; real spikes also carry timing | 12, 17 |
| Leaky integration (τ = RC) | Exponential moving average, RNN state | Same mathematics, different purpose | 4 |
| Refractory period | Rate limits, cooldowns | Loose; no standard layer has it, spiking networks do | 17 |
| Gates m, h, n of HH channels | Sigmoid gates of an LSTM | Loose analogy only | 4 |
| Unreliable release | Dropout | Loose; dropout is a training trick, release noise is always on | 4 |
| Neuromodulators (dopamine) | Learning rate, reward signal | Partly close for dopamine and reward prediction error | 15 |
| Myelin and conduction delays | No counterpart in standard networks | None; spiking hardware can model delays | 17 |
| Glial cells | Normalisation, monitoring | Weak; standard networks have no support cells | 4, 9 |
| Energy used only when firing | Sparse and event-driven computing | The idea is copied in neuromorphic chips; GPUs do not work this way | 16, 17 |

## Neuron cheat sheet

| Quantity | Approximate value |
|---|---|
| Neurons in a human brain | About 86 billion |
| Glia to neuron ratio | About 1 to 1 overall |
| Resting potential | About −70 mV (−65 mV in the squid model) |
| Threshold | About −55 mV |
| Spike peak and length | About +30 to +40 mV, 1 to 2 ms |
| E_K and E_Na (mammal, 37 °C) | About −89 mV and +67 mV |
| Na⁺/K⁺ pump | 3 Na⁺ out, 2 K⁺ in, 1 ATP per cycle |
| Membrane capacitance | About 1 µF/cm² |
| Membrane time constant | About 10 to 20 ms in many neurons |
| Maximum firing rate | A few hundred spikes per second |
| Conduction speed | About 1 m/s bare, up to about 120 m/s myelinated |
| Synaptic cleft | About 20 nm |
| HH squid parameters | g_Na 120, g_K 36, g_L 0.3 mS/cm²; E_Na +50, E_K −77, E_L −54.387 mV |

```text
Nernst: E = (R·T / (z·F)) · ln([out] / [in])       R·T/F ≈ 26.7 mV at 37 °C
RC:     C · dV/dt = −(V − E_L)/R + I               τ = R · C
LIF:    τ · dV/dt = −(V − E_L) + R·I;  V ≥ V_th -> spike, V = V_reset
HH:     C · dV/dt = I − g_Na·m³·h·(V − E_Na) − g_K·n⁴·(V − E_K) − g_L·(V − E_L)
```

## Chapter summary

- A **neuron** receives inputs on its **dendrites**, adds them in the **soma**, starts a spike at the axon's first segment and sends it down the **axon** to **synapses** on other cells. Cajal's **neuron doctrine**, that the brain is made of separate cells, beat Golgi's reticular theory.
- **Glial cells** (astrocytes, oligodendrocytes, Schwann cells, microglia) insulate, clean, defend and support neurons, and they are roughly as many as neurons, not ten times more.
- The **Na⁺/K⁺ pump** (3 Na⁺ out, 2 K⁺ in) builds salt gradients, and open K⁺ leak channels turn them into a **resting potential** of about −70 mV. The **Nernst equation** gives each ion's equilibrium voltage: about −89 mV for K⁺ and +67 mV for Na⁺. The **GHK equation** combines them.
- The membrane is an **RC circuit**: it charges slowly with a **time constant** τ = R · C of about 10 ms, so a neuron is a **leaky integrator** of recent inputs.
- Past a **threshold** near −55 mV, voltage-gated Na⁺ channels open in a runaway loop and make an **all-or-none action potential** of 1 to 2 ms. Na⁺ inactivation and K⁺ channels end it, and a **refractory period** follows. Stronger input means more spikes, not bigger ones.
- The **leaky integrate-and-fire** model (Lapicque, 1907) is an RC circuit plus a threshold-and-reset rule. Its **f–I curve** is the origin of activation functions such as ReLU.
- The **Hodgkin–Huxley model** (1952, Nobel 1963) builds the spike from three gates, m, h and n, using g_Na = 120, g_K = 36 and g_L = 0.3 mS/cm². Threshold, shape and refractory period all emerge from it. It needs a small time step.
- **Myelin** and **nodes of Ranvier** give **saltatory conduction** up to about 120 m/s in thin fibres. Helmholtz first measured nerve speed in 1850.
- At a **chemical synapse**, Ca²⁺ triggers the release of a **neurotransmitter** across a 20 nm cleft, giving an EPSP or IPSP. Loewi proved chemical transmission in 1921. **Electrical synapses** use gap junctions.
- **Glutamate** excites, **GABA** inhibits, and **neuromodulators** such as dopamine, serotonin and noradrenaline change how whole networks respond and learn.
- An **artificial neuron** models a real neuron's **firing rate**: weights for synapses, a sum for dendrites, a bias for the threshold and an activation function for the f–I curve. It drops spike timing, energy use and local learning.

## Key terms

| Term | Simple meaning |
|---|---|
| Neuron | A cell specialised to receive, combine and send electrical signals |
| Dendrite | A short branch of a neuron that receives inputs |
| Soma | The cell body, which holds the nucleus and adds up inputs |
| Axon | The single long output cable of a neuron |
| Myelin | Fatty insulation wrapped around an axon by glial cells |
| Node of Ranvier | A bare gap in the myelin where the spike is regenerated |
| Synapse | The junction where one neuron passes a signal to another |
| Glial cell (glia) | A support cell of the nervous system, such as an astrocyte or microglia |
| Ion | An atom with an electric charge, such as K⁺ or Na⁺ |
| Ion channel | A membrane protein that lets one kind of ion flow down its gradient |
| Na⁺/K⁺ pump | A membrane protein that uses ATP to move 3 Na⁺ out and 2 K⁺ in |
| Resting potential | The voltage of a quiet neuron, about −70 mV |
| Nernst equation | A formula for the voltage at which one ion stops flowing overall |
| Membrane time constant | τ = R · C, how fast the membrane voltage follows its input |
| Threshold | The voltage at which a neuron starts a spike, about −55 mV |
| Action potential (spike) | A brief, all-or-none voltage pulse that travels down the axon |
| Refractory period | The short time after a spike when a new spike is impossible or harder |
| Rate coding | Carrying information in how many spikes per second a neuron fires |
| Leaky integrate-and-fire (LIF) | A neuron model: an RC circuit that spikes and resets at a threshold |
| f–I curve | A neuron's firing rate as a function of its input current |
| Hodgkin–Huxley model | The 1952 equations that build the spike from Na⁺ and K⁺ channel gates |
| Voltage clamp | A feedback circuit that holds the membrane voltage fixed to measure currents |
| Saltatory conduction | The spike jumping from node to node along a myelinated axon |
| Neurotransmitter | A chemical released at a synapse to signal the next cell |
| EPSP / IPSP | A small voltage change at a synapse that pushes a cell towards or away from firing |
| Neuromodulator | A slowly acting, widely spread chemical, such as dopamine, that changes how cells respond |
| Dale's principle | The rule of thumb that a neuron releases the same transmitters at all its synapses |

## Exercises

1. Draw a neuron from memory and label the dendrites, soma, axon hillock, axon, myelin, nodes of Ranvier, terminals and synapses. Next to each part write its counterpart in an artificial neuron, or "none".
2. Use `nernst.py` to compute E_K when the potassium outside rises from 5 mM to 10 mM and to 20 mM. Explain why high blood potassium is dangerous for the heart, using the word "threshold".
3. Change `ghk.py` so that it prints a table of resting voltages for pNa/pK from 0 to 0.2 in steps of 0.01. Find the value that gives exactly −70 mV.
4. In `rc.py`, double R and halve C. What happens to τ and to the final voltage? Predict first, then run it.
5. Replace Euler's method in `rc.py` with the exact formula for a step, V(t + dt) = V∞ + (V(t) − V∞) · e^(−dt/τ), and confirm that it gives the exact answer even with dt = 5 ms.
6. Extend `fi_curve.py` to plot the f–I curve for t_ref = 0, 2 and 5 ms. Describe how the refractory time changes the shape, and say which activation function each curve resembles most.
7. Add **spike-rate adaptation** to the LIF neuron: after each spike, raise the threshold by 2 mV, and let it decay back with a time constant of 100 ms. Show the spike times for a long, steady input.
8. In `hh.py`, find the smallest 1 ms pulse that gives a spike to within 0.1 µA/cm², using a binary search. Then repeat for pulses of 0.5 ms and 5 ms, and describe the trade-off between strength and duration that Lapicque studied.
9. Simulate the HH model with `scipy.integrate.solve_ivp` instead of Euler's method, and compare the peak voltage and the time it takes to run.
10. Model a drug that blocks half the Na⁺ channels by setting g_Na = 60 in `hh.py`. Does the cell still fire? What happens to the peak and the threshold? Local anaesthetics work by blocking Na⁺ channels; explain why they stop pain signals.
11. In `synapse.py`, find the inhibitory weight that brings the output rate down to exactly half of the "excitation only" rate. Then make the inhibitory inputs fire in bursts instead of randomly and see whether the answer changes.
12. Write a one-page explainer for a non-technical friend called "What your phone's AI copied from a brain cell, and what it left out", using the bridge table in section 14.13.

## Interview questions

> **Interview:** How does a resting neuron get its negative voltage?

The Na⁺/K⁺ pump uses ATP to move 3 Na⁺ out and 2 K⁺ in on every cycle, which builds high K⁺ inside and high Na⁺ outside. At rest the membrane has many open K⁺ leak channels and few open Na⁺ channels. K⁺ diffuses out down its gradient, each ion taking a positive charge with it, until the negative voltage left inside pulls back as hard as diffusion pushes out. For K⁺ alone this balance is the Nernst potential, about −89 mV. A small Na⁺ leak pulls the real value up to about −70 mV, which the Goldman–Hodgkin–Katz equation predicts. The pump adds only a few millivolts directly; its main job is to keep the gradients charged.

> **Interview:** What is the Nernst equation, and what does it tell you about K⁺ and Na⁺ in a neuron?

The Nernst equation, E = (R·T / (z·F)) · ln([out]/[in]), gives the voltage at which the electrical force on one kind of ion exactly balances its diffusion, so the ion stops flowing overall. At body temperature R·T/F is about 26.7 mV. With 5 mM K⁺ outside and 140 mM inside, E_K ≈ −89 mV; with 145 mM Na⁺ outside and 12 mM inside, E_Na ≈ +67 mV. These are the lower and upper limits of a neuron's voltage: opening K⁺ channels pulls the cell towards −89 mV and opening Na⁺ channels pulls it towards +67 mV, which is what happens at the peak of a spike.

> **Interview:** Explain the action potential step by step.

Inputs raise the membrane voltage from about −70 mV. When it crosses a threshold near −55 mV, voltage-gated Na⁺ channels open, Na⁺ rushes in, the voltage rises, and more channels open in a positive feedback loop, so the voltage shoots to about +30 to +40 mV. Then Na⁺ channels inactivate and voltage-gated K⁺ channels open, K⁺ flows out and the voltage falls. The slow K⁺ channels cause a brief undershoot below rest, and leak channels restore rest. During the absolute refractory period no new spike is possible; during the relative period a stronger input is needed. The spike is all-or-none, so intensity is coded by firing rate and timing, not spike size.

> **Interview:** Why is a neuron's membrane modelled as an RC circuit, and what does the time constant mean?

The membrane is a thin insulating lipid layer between two conducting salt solutions, which is a capacitor of about 1 µF/cm². The open leak channels are resistors in parallel. So injected current partly charges the capacitor and partly leaks away, and the voltage follows C · dV/dt = −(V − E_L)/R + I. The solution approaches its new level exponentially with time constant τ = R · C, often around 10 to 20 ms. Inputs that arrive within about τ of each other add up; inputs far apart do not. That makes the neuron a leaky integrator, the same mathematics as an exponential moving average.

> **Interview:** What is the leaky integrate-and-fire model, and how does it relate to activation functions in deep learning?

The LIF model is the RC membrane plus a rule: when the voltage reaches a threshold, record a spike, reset the voltage and ignore input for a refractory time. For a steady input current it fires at a rate you can compute exactly, rate = 1 / (t_ref + τ · ln((V∞ − V_reset)/(V∞ − V_th))). That f–I curve is zero below a threshold current, rises above it and saturates at 1/t_ref. A ReLU copies the "zero, then rising" part and a sigmoid copies the saturation. So an activation function is a simplified model of a neuron's firing rate as a function of its input. LIF neurons are also the basic units of spiking neural networks and neuromorphic chips.

> **Interview:** What did Hodgkin and Huxley discover, and what are m, h and n?

Using the voltage clamp on the squid giant axon, they separated the sodium and potassium currents and measured how fast each switched on and off at each voltage. In 1952 they wrote the results as four differential equations: one for the voltage and three for gating variables. m is the fast activation gate of the Na⁺ channel, h is its slower inactivation gate and n is the slow activation gate of the K⁺ channel; the conductances are g_Na · m³ · h and g_K · n⁴, with g_Na = 120 and g_K = 36 mS/cm². The model reproduces the spike's shape, threshold, speed and refractory period without being told about them, and it won them the 1963 Nobel Prize, shared with John Eccles.

> **Interview:** How does myelin speed up nerve signals?

Myelin is a fatty sheath that oligodendrocytes in the CNS and Schwann cells in the PNS wrap around axons. It increases the membrane's resistance and lowers its capacitance, so current spreads much further inside the axon before leaking out. Na⁺ channels are concentrated at the bare nodes of Ranvier between myelin segments, and the spike is regenerated only there, so it effectively jumps from node to node: saltatory conduction. This raises speed from about 1 m/s in thin bare axons to up to about 120 m/s, saves energy because ions cross only at nodes, and lets fast axons be hundreds of times thinner than an unmyelinated axon of the same speed.

> **Interview:** In what ways is an artificial neuron like a biological one, and in what ways is it not?

Both combine many inputs with weights and produce an output that depends nonlinearly on the weighted sum. The weights match synapse strengths, negative weights match inhibitory synapses, the bias matches the distance to threshold and the activation function matches the f–I curve. The differences are large. A real neuron communicates with spikes in time, integrates with a leak, has a refractory period, follows Dale's principle, has noisy synapses, uses energy mainly when it fires and changes its synapses with local rules and neuromodulators. An artificial neuron passes exact real numbers instantly, computes on every input and learns by backpropagating a global error. It is best described as a model of a neuron's average firing rate.
