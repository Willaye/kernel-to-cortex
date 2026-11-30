# Chapter 33: Docker and Docker Compose

Sooner or later every developer hears the sentence "but it works on my machine". Your NestJS API runs perfectly on your laptop, then crashes on the server because the server has a different Node.js version, a missing system library or a PostgreSQL that is two major versions older. A new teammate spends two days installing PostgreSQL, Redis and the right Python before she can run the project once. A client asks you to deploy ScamShield AI on their own server and you have no idea what is already installed there.

Docker removes these problems by packaging an application **together with everything it needs to run**: the operating system files, the runtime (Node.js, Python), the system libraries, the dependencies and your compiled code. The package is called an **image**. A running copy of an image is called a **container**. The same image runs the same way on your laptop, on a teammate's Mac, in GitHub Actions and on a production server. Docker Compose then lets you describe a whole system (API, database, cache, admin tools) in one YAML file and start it with one command.

Today, Docker is part of almost every professional workflow. Railway, Render, Fly.io, AWS, Google Cloud and Kubernetes all run containers. CI pipelines build and test inside containers. Databases for local development run in containers so that nobody installs PostgreSQL by hand any more. This chapter starts with the question "what is a container?" and ends with a complete BloodBridge back end (NestJS, PostgreSQL, Redis and pgAdmin) running from one Compose file, built in CI and ready for a server.

**What you will learn in this chapter**

- The problem Docker solved, and how containers differ from virtual machines
- What images, layers, containers, tags, digests and registries are, and how they relate
- How Docker works inside: the CLI, the daemon, containerd, runc, namespaces and cgroups
- Installing Docker on Linux, macOS and Windows, and running your first containers
- Every important `docker run` flag: `-d`, `-p`, `-e`, `-v`, `--name`, `--rm`, `-it`, `--network`, `--restart`
- Managing containers and images: `ps`, `logs`, `exec`, `inspect`, `stop`, `rm`, `images`, `prune`
- The Dockerfile, instruction by instruction, including `CMD` vs `ENTRYPOINT` and signals
- Layer caching, `.dockerignore`, BuildKit cache mounts and build secrets
- Multi-stage builds for NestJS, Next.js (standalone output) and FastAPI
- Small and secure images: non-root users, slim, Alpine and distroless bases, scanning
- Volumes vs bind mounts, container networking and DNS, environment variables and secrets
- Docker Compose in depth: services, `depends_on` with health checks, volumes, networks, env files, profiles, overrides and `watch`
- Developing with hot reload inside containers, and debugging containers that misbehave
- Building and pushing images in CI to Docker Hub and GHCR, including multi-platform builds
- A Kubernetes overview (pods, deployments, services) and how to decide whether you need it

> **Analogy:** Before the 1950s, ships were loaded by hand: sacks, barrels and boxes of every shape, packed differently at every port. Then the **shipping container** arrived: one standard steel box. The crane, the ship, the train and the lorry do not care what is inside; they only know how to move a standard box. Docker does the same for software. Your app goes into a standard box (the image). Your laptop, the CI runner and the server only need to know how to run a box. We will return to this port throughout the chapter: the **blueprint** of a box is the image, a **box in use** is a container, the **warehouse** where boxes are stored is the registry, and the **harbour master** is Docker Compose.

## 33.1 The problem Docker solved

### "It works on my machine"

An application never runs alone. A NestJS API depends on:

```text
Your code (src/, dist/)
  │
  ├── npm packages (node_modules, exact versions from the lock file)
  │
  ├── The Node.js runtime (version 24? 22? 20?)
  │
  ├── System libraries (OpenSSL, libc, image libraries for sharp)
  │
  ├── Operating system settings (time zone, locale, users, file paths)
  │
  └── Other services (PostgreSQL 17, Redis 7, an SMTP server)
```

Every layer of that list can differ between your laptop, a teammate's laptop and the server. A small difference causes a big failure: `bcrypt` compiled on macOS crashes on Linux, a Python package needs a newer `glibc`, or PostgreSQL 13 on the server rejects SQL that worked on PostgreSQL 17 locally.

Before containers, teams tried three things:

| Approach | How it worked | Why it was painful |
|---|---|---|
| Long README instructions | "Install Node 18, then PostgreSQL 14, then set these variables..." | Manual, slow, out of date within months |
| Configuration tools | Ansible, Chef or Puppet scripts install software on servers | Powerful but complex; laptops still differed from servers |
| Virtual machines | Ship a whole virtual computer with everything installed | Heavy: gigabytes per VM, minutes to boot, a full OS to patch |

> **The problem it solved:** Linux had been growing the building blocks of isolation for decades. `chroot` (1979, in Unix) changed the apparent root folder of a process. FreeBSD **jails** (2000) and Solaris **Zones** isolated groups of processes. Google engineers added **cgroups** to the Linux kernel (merged in 2008) to limit CPU and memory per group of processes, and **namespaces** gave processes their own view of process IDs, networks and file systems. **LXC** (2008) combined these into "Linux containers", but they were hard to use. In 2013, Solomon Hykes and his team at a hosting company called dotCloud released **Docker**. Docker did not invent containers. It made them easy: a simple file format (the Dockerfile) to describe an image, a layered image format that is cheap to store and share, a public registry (Docker Hub) to publish images, and a friendly command line. dotCloud renamed itself Docker, Inc. In 2015, Docker and other companies founded the **Open Container Initiative (OCI)**, which standardised the image format and runtime, so images built by Docker also run on Podman, containerd and Kubernetes.

### What Docker gives you

- **Reproducibility.** The image contains exact versions of everything. Build it once, run it anywhere.
- **Isolation.** Each container has its own file system, processes and network. Two projects can use PostgreSQL 15 and PostgreSQL 17 side by side.
- **Speed.** Containers start in about a second because they do not boot an operating system.
- **Clean machines.** Delete the container and nothing is left behind on your laptop.
- **One artefact for every environment.** The image tested in CI is exactly the image deployed to production.

> **Key idea:** Docker turns "a list of instructions for setting up a machine" into "a file you can run". You stop shipping code plus hope; you ship a tested, runnable box.

> **In one line:** Docker packages an app with its whole runtime environment into an image, so it runs the same way on every machine.

## 33.2 Containers vs virtual machines

### What a virtual machine is

A **virtual machine (VM)** is a complete computer simulated in software. A program called a **hypervisor** (VirtualBox, VMware, KVM, Hyper-V) divides the real hardware between several VMs. Each VM boots its **own full operating system** with its own kernel.

### What a container is

A **container** is an ordinary Linux process (or group of processes) that the kernel isolates from the rest of the machine. All containers on a host **share the host's kernel**. They do not boot anything; they start like any program, but they see their own private world.

Recall from Chapter 1 that the **kernel** is the core of the operating system that manages hardware, memory and processes. That sharing is the whole difference:

```text
 VIRTUAL MACHINES

 ┌────────────┐ ┌────────────┐ ┌────────────┐
 │   App A    │ │   App B    │ │   App C    │
 │   libs     │ │   libs     │ │   libs     │
 │  Guest OS  │ │  Guest OS  │ │  Guest OS  │
 │ + kernel   │ │ + kernel   │ │ + kernel   │
 └────────────┘ └────────────┘ └────────────┘
 ┌──────────────────────────────────────────┐
 │  Hypervisor (KVM, Hyper-V, VirtualBox)   │
 ├──────────────────────────────────────────┤
 │                Hardware                  │
 └──────────────────────────────────────────┘

 CONTAINERS

 ┌────────────┐ ┌────────────┐ ┌────────────┐
 │   App A    │ │   App B    │ │   App C    │
 │   libs     │ │   libs     │ │   libs     │
 └────────────┘ └────────────┘ └────────────┘
 ┌──────────────────────────────────────────┐
 │   Container runtime (Docker Engine)      │
 ├──────────────────────────────────────────┤
 │   Host OS with ONE shared kernel         │
 ├──────────────────────────────────────────┤
 │                Hardware                  │
 └──────────────────────────────────────────┘
```

| | Virtual machine | Container |
|---|---|---|
| Contains | Full OS + kernel + app | App + libraries + OS user-space files, no kernel |
| Size | Gigabytes | Megabytes (often 50 to 300 MB) |
| Start time | Tens of seconds to minutes | Usually under a second |
| Isolation | Very strong (separate kernels) | Strong, but the kernel is shared |
| Runs other OS kernels | Yes (Windows VM on Linux) | No: Linux containers need a Linux kernel |
| Typical use | Separate customers, different OSes, legacy software | Packaging and running apps and services |

> **Difference:** **container vs virtual machine.** A VM pretends to be a whole computer and runs its own kernel. A container is an isolated process that shares the host's kernel. VMs give stronger isolation and can run any OS; containers are far lighter and faster. In the cloud, the two are usually combined: your containers run inside a VM that the provider rents to you.

> **Analogy:** A virtual machine is a separate house with its own foundations, plumbing and electricity. A container is a flat in an apartment block: it has its own front door, rooms and key, but it shares the building's foundations and water mains (the kernel) with every other flat.

### How the kernel isolates a container

Two Linux kernel features do almost all the work.

**Namespaces** control what a process can **see**:

| Namespace | What the container gets its own copy of |
|---|---|
| `pid` | Process IDs. Inside the container, your app is process 1 |
| `net` | Network interfaces, IP address, ports, routing table |
| `mnt` | Mounted file systems: the container sees its image as `/` |
| `uts` | Host name |
| `ipc` | Shared memory and message queues |
| `user` | User and group IDs (root inside can map to a normal user outside) |

**Control groups (cgroups)** control how much a process can **use**: CPU time, memory, disk I/O and the number of processes. When you run `docker run --memory 512m`, Docker writes that limit into a cgroup, and the kernel kills the process if it uses more.

> **Try it:** On Linux, run `docker run --rm alpine ps aux`. You see only one or two processes, and the first has PID 1. Then run `ps aux | wc -l` on your host and you see hundreds. The container's `pid` namespace hides every other process on the machine.

### Docker on macOS and Windows

Containers need a Linux kernel. macOS and Windows do not have one, so **Docker Desktop** runs a small, hidden Linux VM and runs your containers inside it. On Windows, Docker Desktop uses **WSL 2** (Chapter 3) as that VM. This is why containers on a Mac use a fixed share of memory set in Docker Desktop's settings, and why file access through bind mounts can be slower on macOS and Windows than on Linux.

> **Note:** "Windows containers" also exist. They run Windows programs on a Windows kernel and are used for old .NET Framework apps. Everything in this book uses Linux containers, which is what you will meet almost everywhere.

> **Warning:** Because containers share the host kernel, a kernel bug can in rare cases let a process escape its container. Treat containers as a strong fence, not a vault. Do not run untrusted code from strangers in containers on a server that holds valuable data, and keep the host's kernel and Docker updated.

> **In one line:** A container is a normal process that namespaces hide from the rest of the system and cgroups limit, sharing the host's kernel instead of booting its own.

> **From the past:** In February 2019 researchers disclosed a flaw in **runc**, the low-level tool that Docker, containerd and most Kubernetes setups use to start containers. A malicious container whose process ran as root could overwrite the runc program on the host, and the next time runc ran, the attacker's code ran as root on the host itself. Patches came out quickly, but every container platform had to be updated. The bug was a sharp reminder that containers share the host's kernel and some of its tools, so the wall around a container is thinner than the wall around a virtual machine. The lesson for you: run containers as a non-root user and keep Docker and the host patched, because isolation bugs do happen.

## 33.3 Images, layers, containers and registries

These four words are the vocabulary of Docker. Get them clear and the rest of the chapter is easy.

### Image

An **image** is a read-only template that contains a file system (an `/usr`, an `/app`, a `node` binary and so on) plus metadata: which command to run, which port it listens on, which user to run as, and which environment variables to set. An image never changes once it is built.

### Container

A **container** is a running (or stopped) instance of an image. Docker adds a thin **writable layer** on top of the read-only image, so the process can create and change files. You can start many containers from one image, and each gets its own writable layer.

> **Difference:** **image vs container.** An image is the **class**; a container is the **object** (Chapter 5). The image is the recipe or blueprint, read-only and shareable. The container is the running thing made from it, with its own state. Deleting a container does not delete its image; you cannot delete an image while a container still uses it.

### Layers

An image is not one big file. It is a **stack of layers**. Each instruction in a Dockerfile that changes files (`RUN`, `COPY`, `ADD`) produces one layer, which records only the files that changed. Docker stacks the layers with a **union file system** (on Linux, the `overlay2` driver), so the container sees one merged folder tree.

```text
  Container "api-1"                 Container "api-2"
 ┌──────────────────────────┐     ┌──────────────────────────┐
 │ writable layer (logs,    │     │ writable layer           │
 │ temp files) - deleted    │     │ (its own changes)        │
 │ with the container       │     │                          │
 └────────────┬─────────────┘     └─────────────┬────────────┘
              │      both share the same        │
              └──────── read-only layers ───────┘
                              │
 ┌────────────────────────────▼────────────────────────────┐
 │ Layer 4: COPY dist/  (your compiled app, 2 MB)          │
 ├─────────────────────────────────────────────────────────┤
 │ Layer 3: RUN npm ci --omit=dev  (node_modules, 80 MB)   │
 ├─────────────────────────────────────────────────────────┤
 │ Layer 2: WORKDIR /app                                   │
 ├─────────────────────────────────────────────────────────┤
 │ Layer 1: node:24-alpine base (Alpine + Node.js, 50 MB)  │
 └─────────────────────────────────────────────────────────┘
```

Layers bring three big benefits:

1. **Sharing.** Ten images built on `node:24-alpine` store the base layer once on disk.
2. **Fast pushes and pulls.** When you change only your code, only the small top layer is uploaded or downloaded.
3. **Build caching.** Docker reuses unchanged layers from the last build instead of rebuilding them (section 33.9).

When a container modifies a file that lives in a lower layer, the file is first copied up into the writable layer (**copy-on-write**). The image itself never changes.

> **Common mistake:** Thinking that deleting a file in a later Dockerfile instruction makes the image smaller. If layer 3 downloads a 500 MB file and layer 4 runs `rm` on it, the file is hidden but still stored in layer 3, and the image is still 500 MB bigger. Delete temporary files **in the same `RUN` instruction** that created them, or use a multi-stage build (section 33.10) so they never reach the final image.

### Registries, repositories, tags and digests

A **registry** is a server that stores and serves images. **Docker Hub** (`docker.io`) is the default public registry. **GitHub Container Registry** (`ghcr.io`) stores images next to your GitHub code. Cloud providers have their own: Amazon ECR, Google Artifact Registry, Azure Container Registry.

An image reference has several parts:

```text
   ghcr.io / willaye / bloodbridge-api : 1.4.0
   └──┬──┘   └──┬──┘   └──────┬──────┘   └─┬─┘
   registry  namespace    repository      tag
             (user/org)

   postgres:17-alpine   is short for   docker.io/library/postgres:17-alpine
   (official images live in the "library" namespace on Docker Hub)

   node@sha256:4c7e...e1a   a digest: the exact content, never changes
```

| Term | Meaning | Example |
|---|---|---|
| Registry | The server | `docker.io`, `ghcr.io` |
| Repository | A named collection of versions of one image | `willaye/bloodbridge-api` |
| Tag | A human label for one version; **can be moved** to point at a new image | `1.4.0`, `17-alpine`, `latest` |
| Digest | A SHA-256 hash of the image content; **cannot change** | `sha256:4c7e...` |

> **Difference:** **tag vs digest.** A tag is like a branch name in Git (Chapter 32): `node:24-alpine` points to the newest 24.x build today and to a newer one next month. A digest is like a commit hash: `node@sha256:...` always means exactly the same bytes. Use tags while developing; pin digests (or at least exact version tags) when you need builds that never change by surprise.

> **Common mistake:** Deploying `myapp:latest`. `latest` is not "the newest version"; it is just the default tag name that Docker uses when you do not write one. It moves every time someone pushes without a tag, so you cannot tell which code is running or roll back to "the previous latest". Tag every release with a version or the Git commit SHA (`bloodbridge-api:1.4.0`, `bloodbridge-api:3f9c2ab`).

### How the pieces fit together

```text
 Dockerfile ──docker build──► Image ──docker push──► Registry
 (recipe)                     (blueprint)            (warehouse)
                                │                       │
                           docker run              docker pull
                                │                       │
                                ▼                       ▼
                            Container  ◄──docker run── Image on
                            (running box)              another machine
```

> **Analogy:** Back at the port: the **Dockerfile** is the packing list, the **image** is the sealed and labelled master box design, the **registry** is the warehouse where the boxes are stored, and a **container** is a box that has been opened and put to work on a lorry. The tag is the label on the box; the digest is the box's unique serial number.

> **In one line:** A Dockerfile builds an image made of cached layers, a registry stores it under tags and digests, and a container is a running instance of it with a thin writable layer.

## 33.4 How Docker works inside

When you type `docker run`, several programs cooperate:

```text
 You ──► docker (CLI client)
            │  REST API over a Unix socket: /var/run/docker.sock
            ▼
         dockerd (the Docker daemon / Docker Engine)
            │  builds images (BuildKit), manages networks, volumes
            ▼
         containerd (manages container lifecycles and image storage)
            │
            ▼
         runc (creates namespaces + cgroups, starts the process, exits)
            │
            ▼
         Your process, isolated: node dist/main.js  (PID 1 inside)
```

| Component | Job |
|---|---|
| `docker` CLI | The command you type. It only sends requests; it does no real work itself |
| `dockerd` | The background service (daemon) that does the work: images, containers, networks, volumes |
| BuildKit | The modern build engine inside Docker that runs Dockerfiles, in parallel and with caching |
| `containerd` | An industry-standard runtime manager, also used directly by Kubernetes |
| `runc` | The low-level OCI runtime that asks the kernel to create the isolated process |

Because the CLI talks to the daemon through an API, the daemon can be on another machine. `DOCKER_HOST=ssh://deploy@server docker ps` lists the containers on a remote server.

> **Warning:** Access to `/var/run/docker.sock` is equal to **root access** on the host. Anyone who can talk to the daemon can start a container that mounts `/` from the host and changes any file. Adding a user to the `docker` group gives them this power. Never mount the Docker socket into a container you do not fully trust, and never expose the daemon on a network port without TLS.

> **Note:** **Podman** is an alternative container engine from Red Hat with a nearly identical CLI (`podman run`, `podman build`). It runs without a central daemon and rootless by default. Because both follow the OCI standards, images built with one run on the other.

> **Looking ahead:** WebAssembly (Wasm), first built to run fast code in browsers, can also run on servers as a tiny sandboxed program that starts in milliseconds and runs on any CPU. Docker has added experimental support for running Wasm modules next to normal containers, and containerd-based runtimes can schedule them on Kubernetes. Expect Wasm to grow for small functions, plug-ins and edge code, while Linux containers remain the default for full applications and databases. What to learn now: notice that the ideas in this chapter, images, registries and runtimes, are not tied to Linux processes, so your skills will transfer if part of your work moves to Wasm.

## 33.5 Installing Docker and running your first container

### Installing

| System | What to install |
|---|---|
| Ubuntu / Debian | **Docker Engine** from Docker's official apt repository (the Ubuntu `docker.io` package is often older) |
| macOS | **Docker Desktop** (includes Engine, CLI, Compose and BuildKit in a Linux VM). OrbStack and Colima are lighter alternatives |
| Windows | **Docker Desktop** with the WSL 2 backend; run commands from your Ubuntu WSL terminal |

On Ubuntu, Docker's documentation provides a convenience script for development machines:

```bash
# Development machines only: review the script before running it on servers
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Let your user run docker without sudo (log out and in again afterwards)
sudo usermod -aG docker $USER

# Check the installation
docker version            # client and server (daemon) versions
docker compose version    # Compose v2 plugin
docker info               # storage driver, number of containers, resources
```

> **Tip:** For production servers, follow the "Install Docker Engine on Ubuntu" page in the official documentation, which adds Docker's apt repository and its signing key. Then Docker updates arrive with your normal `sudo apt upgrade`.

> **Note:** Rootless mode lets the Docker daemon itself run as a normal user, so even a full container escape does not give root on the host. It has some limits (ports below 1024, some storage drivers), but it is worth considering for shared servers.

### Hello, world

```bash
docker run hello-world
```

That one command did four things:

1. Looked for the image `hello-world:latest` locally and did not find it.
2. **Pulled** it from Docker Hub.
3. Created a container from it and started it.
4. Printed the program's output and stopped when the program exited.

A container lives exactly as long as its main process. `hello-world` prints a message and exits, so the container stops.

### An interactive container

```bash
# -i keeps stdin open, -t gives you a terminal; together: -it
docker run -it --rm ubuntu:24.04 bash

# Now you are inside the container:
cat /etc/os-release     # Ubuntu 24.04, even if your host is Fedora or macOS
whoami                  # root (inside the container)
apt update && apt install -y curl   # changes only this container's writable layer
exit                    # the main process (bash) ends, so the container stops
```

`--rm` deletes the container when it stops, so experiments leave nothing behind. Run the same command again and `curl` is gone: you got a fresh container from the unchanged image.

### A real service: PostgreSQL in one command

This is the moment Docker earns its place on a developer's laptop:

```bash
docker run -d \
  --name bb-postgres \
  -e POSTGRES_USER=bloodbridge \
  -e POSTGRES_PASSWORD=devpassword \
  -e POSTGRES_DB=bloodbridge \
  -p 127.0.0.1:5432:5432 \
  -v bb-pgdata:/var/lib/postgresql/data \
  postgres:17-alpine

docker ps                                   # it is running
docker logs bb-postgres                     # "database system is ready to accept connections"
docker exec -it bb-postgres psql -U bloodbridge   # a psql shell inside the container
```

Your NestJS app on the host now connects with `DATABASE_URL=postgresql://bloodbridge:devpassword@localhost:5432/bloodbridge`. Need PostgreSQL 16 for another client project? Run a second container on port 5433. Nothing is installed on your machine, and `docker rm -f bb-postgres` removes it completely (the data stays in the `bb-pgdata` volume until you remove that too).

> **Real-world example:** In **BloodBridge**, the `README` used to have a page of instructions for installing PostgreSQL and Redis on Ubuntu, macOS and Windows. With Docker, it says "install Docker, run `docker compose up -d`, run `npm run start:dev`". A new contributor runs the whole back end in five minutes, with exactly the PostgreSQL major version that production uses.

> **Try it:** Run the PostgreSQL command above, then `docker exec -it bb-postgres psql -U bloodbridge -c "select version();"`. Stop the container with `docker stop bb-postgres`, start it again with `docker start bb-postgres`, and check that a table you created is still there.

## 33.6 Running containers: `docker run` in depth

`docker run` is really two commands in one: `docker create` (make a container from an image) followed by `docker start` (run its main process). Its general shape is:

```text
docker run [OPTIONS] IMAGE[:TAG] [COMMAND] [ARGS...]
           └───┬───┘ └────┬────┘ └─────────┬────────┘
     how to run it   what to run   optional: replace the image's
                                    default command
```

Everything after the image name is passed to the container, not to Docker. `docker run --rm node:24-alpine node -v` runs `node -v` inside the container instead of the image's default command.

### The flags you will use every day

| Flag | Meaning | Example |
|---|---|---|
| `-d`, `--detach` | Run in the background and print the container ID | `docker run -d redis:7-alpine` |
| `-it` | Interactive terminal (`-i` keep stdin open, `-t` allocate a TTY) | `docker run -it ubuntu bash` |
| `--name` | Give the container a fixed name instead of a random one | `--name bb-redis` |
| `--rm` | Delete the container automatically when it stops | `docker run --rm alpine echo hi` |
| `-p host:container` | Publish a container port on a host port | `-p 3000:3000`, `-p 127.0.0.1:5432:5432` |
| `-e KEY=value` | Set an environment variable | `-e NODE_ENV=production` |
| `--env-file` | Load many variables from a file | `--env-file .env.docker` |
| `-v` | Mount a volume or a host folder | `-v pgdata:/var/lib/postgresql/data` |
| `--mount` | The long, explicit form of `-v` | `--mount type=volume,src=pgdata,dst=/data` |
| `-w` | Working directory inside the container | `-w /app` |
| `--network` | Attach to a Docker network | `--network bloodbridge-net` |
| `--restart` | Restart policy: `no`, `on-failure`, `always`, `unless-stopped` | `--restart unless-stopped` |
| `--memory`, `--cpus` | Resource limits (cgroups) | `--memory 512m --cpus 1.5` |
| `-u` | Run as a given user | `-u 1000:1000` |
| `--init` | Run a tiny init process as PID 1 that forwards signals and reaps zombies | `--init` |
| `--entrypoint` | Replace the image's entrypoint | `--entrypoint sh` |

### Ports: `-p` explained

A container has its own network namespace, so a server listening on port 3000 inside the container is **not** reachable from your host until you publish the port.

```text
 Browser ──► localhost:8080 (host)
                 │   -p 8080:3000
                 ▼
            container's port 3000 ──► NestJS listening on 0.0.0.0:3000

 -p 8080:3000              host port 8080 on ALL host interfaces
 -p 127.0.0.1:8080:3000    host port 8080 on localhost only
 -p 3000                   a random free host port (see `docker port`)
```

> **Difference:** **`EXPOSE` vs `-p`.** `EXPOSE 3000` in a Dockerfile is only documentation: it records which port the app uses and publishes nothing. `-p 8080:3000` (or `ports:` in Compose) actually opens the port on the host. Containers on the same Docker network can reach each other's ports without either.

> **Common mistake:** The app inside the container listens on `localhost` (`127.0.0.1`). Inside a container, `localhost` means "this container only", so the published port connects to nothing and the browser shows "connection reset". Make servers listen on `0.0.0.0`: `app.listen(3000, '0.0.0.0')` in NestJS, `uvicorn main:app --host 0.0.0.0` in FastAPI, and `HOSTNAME=0.0.0.0` for the Next.js standalone server.

> **Warning:** On Linux, ports published with `-p 5432:5432` bypass the `ufw` firewall, because Docker writes its own `iptables` rules. Your "firewalled" PostgreSQL is then reachable from the whole internet. On servers, publish databases on `127.0.0.1` only (`-p 127.0.0.1:5432:5432`), or do not publish them at all and let only containers on the same network reach them.

### Restart policies

| Policy | Behaviour |
|---|---|
| `no` (default) | Never restart |
| `on-failure[:N]` | Restart only if the process exits with a non-zero code, optionally at most N times |
| `always` | Always restart, including after the Docker daemon restarts (for example after a reboot) |
| `unless-stopped` | Like `always`, but not if you stopped it yourself with `docker stop` |

`unless-stopped` is the usual choice for services on a single server.

### Overriding the command

```bash
# The image's default command runs the server; override it for one-off tasks
docker run --rm bloodbridge-api:1.4.0 node dist/scripts/send-reminders.js

# Open a shell in an image to look around (alpine images have sh, not bash)
docker run --rm -it --entrypoint sh bloodbridge-api:1.4.0

# Check what Python version an image contains
docker run --rm python:3.13-slim python --version
```

> **Tip:** `docker run --rm -it -v "$PWD":/work -w /work node:24-alpine sh` gives you a throwaway Node 24 environment with your current folder mounted. It is a quick way to test your project on a different Node version without installing anything.

> **In one line:** `docker run` creates and starts a container; `-d` backgrounds it, `-p` publishes ports, `-e` sets variables, `-v` mounts storage, `--name` names it and `--rm` cleans it up.

## 33.7 Managing containers and images

### The life of a container

```text
            docker create          docker start
  image ───────────────► created ──────────────► running
                                                  │  ▲
                                   docker stop    │  │ docker start
                                   (SIGTERM, then │  │ docker restart
                                    SIGKILL after │  │
                                    10 s)         ▼  │
                                                exited ──docker rm──► gone
                                                  ▲
                         process exits or crashes ┘
```

### Containers

```bash
docker ps                       # running containers
docker ps -a                    # all containers, including stopped ones
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'

docker logs bb-postgres         # everything the main process wrote to stdout/stderr
docker logs -f --tail 100 api   # follow the last 100 lines live (like tail -f)
docker logs --since 10m api     # only the last ten minutes

docker exec -it api sh          # open a shell inside a RUNNING container
docker exec api env             # run one command inside it
docker exec -it bb-postgres psql -U bloodbridge -d bloodbridge

docker stop api                 # graceful: SIGTERM, wait up to 10 s, then SIGKILL
docker stop -t 30 api           # give it 30 seconds to shut down
docker kill api                 # immediate SIGKILL
docker start api                # start a stopped container again (same writable layer)
docker restart api
docker rm api                   # delete a stopped container
docker rm -f api                # stop and delete in one step

docker inspect api              # full JSON: IP address, mounts, env, health, restart count
docker inspect -f '{{.State.Health.Status}}' api
docker stats                    # live CPU, memory, network per container (like top)
docker top api                  # processes inside the container
docker cp api:/app/logs/error.log ./error.log   # copy files out of (or into) a container
docker port api                 # which host ports map to which container ports
```

> **Difference:** **`docker exec` vs `docker run`.** `docker run` creates a **new** container from an image. `docker exec` runs an extra command inside an **existing, running** container. To look inside your running API, use `docker exec -it api sh`. Running `docker run -it bloodbridge-api sh` instead gives you a fresh copy that knows nothing about the running one.

> **Difference:** **`docker stop` vs `docker kill`.** `stop` sends `SIGTERM` so the app can finish requests and close database connections, and only sends `SIGKILL` if it has not exited after the timeout. `kill` sends `SIGKILL` straight away, like `kill -9` in Chapter 3. Use `stop`; keep `kill` for frozen containers.

### Images

```bash
docker images                         # local images (also: docker image ls)
docker pull node:24-alpine            # download without running
docker image inspect node:24-alpine   # metadata: layers, env, default command, architecture
docker history bloodbridge-api:1.4.0  # every layer, its size and the instruction that made it
docker tag bloodbridge-api:1.4.0 ghcr.io/willaye/bloodbridge-api:1.4.0   # add another name
docker rmi bloodbridge-api:1.3.0      # remove an image (also: docker image rm)
docker save -o api.tar bloodbridge-api:1.4.0   # export to a file (for offline servers)
docker load -i api.tar                          # import it on the other machine
```

### Cleaning up disk space

Docker keeps everything until you delete it: old images, stopped containers, unused volumes and the build cache. After a few months this can be tens of gigabytes.

```bash
docker system df                 # how much space images, containers, volumes and cache use

docker container prune           # delete all stopped containers
docker image prune               # delete "dangling" images (untagged leftovers of rebuilds)
docker image prune -a            # delete every image not used by a container
docker builder prune             # delete the build cache
docker volume prune              # delete unused volumes  (DATA!)
docker system prune              # containers + networks + dangling images + build cache
```

> **Warning:** `docker volume prune` and `docker system prune --volumes` permanently delete the data in every volume that no container is using at that moment. If your PostgreSQL container is stopped, its database is "unused" and is deleted. Run `docker volume ls` first, and back up important volumes (section 33.14) before pruning.

> **Tip:** Name your containers and volumes after the project (`bb-postgres`, `bb-pgdata`). When you have five client projects on one laptop, `docker ps -a` and `docker volume ls` stay readable, and you never prune the wrong client's database.

> **In one line:** `ps`, `logs`, `exec` and `inspect` let you see inside containers; `stop`, `rm` and `prune` clean them up; `images`, `tag`, `history` and `rmi` manage the images they come from.

## 33.8 The Dockerfile, instruction by instruction

A **Dockerfile** is a plain text file, usually called `Dockerfile` with no extension, that lists the steps to build an image. Each line starts with an **instruction** in capital letters. Docker runs them from top to bottom.

Here is a small but complete Dockerfile for a plain Express or Node.js API. We will improve it step by step through the chapter.

```dockerfile
# syntax=docker/dockerfile:1
# Start from an official image that already contains Node.js 24 on Alpine Linux
FROM node:24-alpine

# All following paths are relative to /app (created if missing)
WORKDIR /app

# Copy only the dependency manifests first, so this layer stays cached
COPY package.json package-lock.json ./

# Install exact versions from the lock file
RUN npm ci --omit=dev

# Now copy the rest of the source code
COPY . .

# Default environment for the running container
ENV NODE_ENV=production PORT=3000

# Documentation: the app listens on 3000
EXPOSE 3000

# Drop root privileges; the official image ships a user called "node"
USER node

# The command the container runs (exec form)
CMD ["node", "src/server.js"]
```

```bash
# Build: -t names the image, "." is the build context (the folder sent to Docker)
docker build -t bb-express:dev .

# Run it
docker run --rm -p 3000:3000 bb-express:dev
```

### Every instruction explained

| Instruction | What it does | Creates a layer? |
|---|---|---|
| `FROM` | Sets the base image. Every Dockerfile starts with it (after optional `ARG` and parser directives) | Uses the base's layers |
| `WORKDIR` | Sets (and creates) the current folder for later instructions and for the container | Tiny |
| `COPY` | Copies files from the build context (or another stage) into the image | Yes |
| `ADD` | Like `COPY`, but can also unpack local `.tar` archives and download URLs | Yes |
| `RUN` | Runs a command at **build** time (install packages, compile) | Yes |
| `ENV` | Sets an environment variable for later build steps **and** the running container | Metadata |
| `ARG` | Defines a build-time variable, passed with `--build-arg`; gone at run time | No |
| `EXPOSE` | Documents the port the app listens on | Metadata |
| `USER` | Sets the user (and group) for later `RUN` steps and for the container | Metadata |
| `CMD` | The default command, easy to override at `docker run` | Metadata |
| `ENTRYPOINT` | The fixed executable; `CMD` becomes its default arguments | Metadata |
| `HEALTHCHECK` | A command Docker runs regularly to test that the app works | Metadata |
| `LABEL` | Key-value metadata (source repository, version, maintainer) | Metadata |
| `VOLUME` | Declares a path as a mount point for persistent data | Metadata |
| `SHELL` | Changes the shell used by shell-form commands | Metadata |
| `STOPSIGNAL` | The signal `docker stop` sends (default `SIGTERM`) | Metadata |

### `FROM`: choosing a base image

```dockerfile
FROM node:24-alpine                 # official Node 24 on Alpine Linux, small
FROM node:24-slim                   # official Node 24 on a trimmed Debian, glibc
FROM python:3.13-slim               # official Python 3.13 on trimmed Debian
FROM postgres:17-alpine             # you can also build on top of service images
FROM node:24-alpine AS build        # "AS" names a stage for multi-stage builds
FROM --platform=linux/amd64 node:24-alpine   # force an architecture
```

Prefer **official images** (the Docker Official Images program on Docker Hub: `node`, `python`, `postgres`, `redis`, `nginx`) or images published by the project itself. They are maintained, scanned and rebuilt when security fixes come out.

### `WORKDIR`

```dockerfile
WORKDIR /app        # use absolute paths; later COPY ./ goes to /app
```

> **Common mistake:** Writing `RUN cd /app && npm ci` and expecting the next instruction to be in `/app`. Each `RUN` starts a fresh shell, so `cd` only lasts for that one line. Use `WORKDIR` to change folder for everything that follows.

### `COPY` and `ADD`

```dockerfile
COPY package.json package-lock.json ./          # several sources, destination ends with /
COPY src ./src                                  # a folder
COPY --chown=node:node . .                      # set the owner while copying
COPY --from=build /app/dist ./dist              # copy from an earlier stage
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv   # copy a file out of another image
```

> **Difference:** **`COPY` vs `ADD`.** `COPY` copies files and nothing else, so it is predictable. `ADD` also extracts local tar archives automatically and can fetch remote URLs, which surprises readers of the Dockerfile and can pull in unverified files. Use `COPY` by default and `ADD` only when you really want automatic extraction.

### `RUN`: shell form and exec form

```dockerfile
# Shell form: runs through /bin/sh -c, so &&, pipes and variables work
RUN apk add --no-cache openssl && npm ci

# Exec form: a JSON array, no shell, no variable expansion
RUN ["npm", "ci"]

# Combine related commands and clean up in the SAME layer
RUN apt-get update \
 && apt-get install -y --no-install-recommends libpq5 \
 && rm -rf /var/lib/apt/lists/*
```

The last example is the standard pattern on Debian-based images: update the package list, install only what you need, then delete the package list so it is not stored in the layer. On Alpine, `apk add --no-cache` does the same in one flag.

> **Common mistake:** Putting `RUN apt-get update` and `RUN apt-get install ...` on separate lines. The `update` layer is cached forever, so months later `install` uses an old package list and fails with "404 Not Found" or installs outdated packages. Always run `update` and `install` in the same `RUN`.

### `ENV` and `ARG`

```dockerfile
# ARG: only during the build. Override with: docker build --build-arg NODE_VERSION=22 .
ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-alpine

# An ARG declared before FROM must be declared again to use it after FROM
ARG APP_VERSION=dev

# ENV: available during the build AND in the running container
ENV NODE_ENV=production \
    APP_VERSION=${APP_VERSION}
```

> **Difference:** **`ARG` vs `ENV`.** `ARG` exists only while the image is being built and is set with `docker build --build-arg`. `ENV` is baked into the image and every container started from it sees it, and it can be overridden with `docker run -e`. Use `ARG` for build choices (a version to install); use `ENV` for runtime settings with safe defaults (`NODE_ENV`, `PORT`).

> **Warning:** Neither `ARG` nor `ENV` is safe for secrets. `ENV` values are visible to anyone with `docker inspect`, and `ARG` values are recorded in the image history (`docker history --no-trunc`). Never pass an API key or database password with `--build-arg`. Use build secrets (section 33.9) for build time and runtime environment variables or secret files (section 33.16) for run time.

### `USER`

```dockerfile
# Official node images include a "node" user (UID 1000)
USER node

# On images without one, create a system user first (Debian syntax)
RUN groupadd --system app && useradd --system --gid app --no-create-home app
USER app
```

Everything after `USER` runs as that user, including the container's main process. Section 33.13 explains why this matters.

### `HEALTHCHECK`

```dockerfile
# Every 30 s, run healthcheck.js; 3 failures in a row mark the container "unhealthy"
COPY healthcheck.js ./
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD ["node", "healthcheck.js"]
```

```javascript
// healthcheck.js: exit 0 if the API answers 2xx, otherwise exit 1
fetch('http://127.0.0.1:3000/health')
  .then((res) => process.exit(res.ok ? 0 : 1))
  .catch(() => process.exit(1));
```

| Option | Meaning |
|---|---|
| `--interval` | Time between checks |
| `--timeout` | How long one check may take before it counts as failed |
| `--start-period` | Grace period after start; failures here do not count |
| `--retries` | Consecutive failures before the status becomes `unhealthy` |

The command must exit with `0` for healthy and `1` for unhealthy. `docker ps` then shows `(healthy)` or `(unhealthy)` in the status column. The script uses Node's built-in `fetch` (Node 18 and later), because slim and distroless images have no `curl`. On Alpine, BusyBox's `wget -qO- http://127.0.0.1:3000/health` also works.

> **Note:** Docker itself does not restart an unhealthy container; it only reports the status. Docker Compose uses it for `depends_on: condition: service_healthy`, and orchestrators such as Docker Swarm and Kubernetes (which has its own probes) act on failing checks.

### `LABEL`

```dockerfile
# Standard OCI labels: GHCR uses "source" to link the image to its repository
LABEL org.opencontainers.image.source="https://github.com/willaye/bloodbridge-api" \
      org.opencontainers.image.description="BloodBridge NestJS API"
```

### Parser directives and comments

The first line `# syntax=docker/dockerfile:1` is a **parser directive**. It tells BuildKit to use the latest stable Dockerfile syntax, which enables features such as cache mounts and secret mounts. It must be the very first line. Other lines beginning with `#` are comments.

> **Common mistake:** Writing a comment at the end of an instruction, such as `RUN npm ci  # install deps`. Docker comments only work at the start of a line. On a `RUN` line the shell may treat it as a comment by luck, but on `COPY`, `ENV` or `EXPOSE` the text becomes part of the instruction and breaks it. Put comments on their own line.

> **In one line:** A Dockerfile starts `FROM` a base, sets a `WORKDIR`, `COPY`s files and `RUN`s build steps, sets `ENV`, `USER`, `EXPOSE` and `HEALTHCHECK`, and ends with the `CMD` the container runs.

### `CMD` vs `ENTRYPOINT`

Both define what runs when the container starts, and they are the most confused pair in Docker.

```dockerfile
# Only CMD: the whole command is a default you can replace
CMD ["node", "dist/main.js"]
#   docker run api                       -> node dist/main.js
#   docker run api node dist/worker.js   -> node dist/worker.js

# Only ENTRYPOINT: the container always runs this program
ENTRYPOINT ["node"]
#   docker run api dist/worker.js        -> node dist/worker.js

# Both: ENTRYPOINT is the program, CMD is its default arguments
ENTRYPOINT ["node"]
CMD ["dist/main.js"]
#   docker run api                       -> node dist/main.js
#   docker run api dist/worker.js        -> node dist/worker.js
```

| You write at `docker run` | Only `CMD` | `ENTRYPOINT` + `CMD` |
|---|---|---|
| Nothing | Runs `CMD` | Runs `ENTRYPOINT CMD` |
| `image something` | Runs `something` instead | Runs `ENTRYPOINT something` |
| `--entrypoint sh image` | Runs `sh` | Runs `sh` (both replaced) |

> **Difference:** **`CMD` vs `ENTRYPOINT`.** `CMD` is a default that anyone can swap out by adding a command after the image name. `ENTRYPOINT` is the fixed program the container is built around; extra words become its arguments. For application images, `CMD ["node", "dist/main.js"]` alone is simplest. Use `ENTRYPOINT` for images that behave like a command-line tool, or for a start-up script that prepares things and then runs whatever `CMD` says.

A common professional pattern is an entrypoint script that does set-up work and then hands over control with `exec`:

```bash
#!/bin/sh
# docker-entrypoint.sh
set -e

# Example set-up: read a secret file into an environment variable if it exists
if [ -f /run/secrets/jwt_secret ]; then
  export JWT_SECRET="$(cat /run/secrets/jwt_secret)"
fi

# Replace this shell with the CMD (for example: node dist/main.js).
# "exec" makes node become PID 1, so it receives SIGTERM directly.
exec "$@"
```

```dockerfile
COPY --chmod=755 docker-entrypoint.sh /usr/local/bin/
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "dist/main.js"]
```

### Shell form vs exec form, and why PID 1 matters

```dockerfile
CMD ["node", "dist/main.js"]     # exec form: node is PID 1
CMD node dist/main.js            # shell form: /bin/sh -c "node dist/main.js"
CMD ["npm", "run", "start:prod"] # npm is PID 1, node is its child
```

When you run `docker stop`, Docker sends `SIGTERM` to **PID 1** in the container. If PID 1 is a shell or `npm`, the signal may never reach Node. Your shutdown hooks (closing Prisma, finishing Socket.IO connections, letting BullMQ jobs complete) never run. After 10 seconds Docker sends `SIGKILL` and the process dies mid-request.

```text
 docker stop
     │ SIGTERM
     ▼
 PID 1: /bin/sh -c "node dist/main.js"     (shell form)
     │   shell does not forward SIGTERM
     ✗
 node (PID 7) keeps running ... 10 s later SIGKILL ... requests cut off

 docker stop
     │ SIGTERM
     ▼
 PID 1: node dist/main.js                  (exec form)
     → app.enableShutdownHooks() closes DB, finishes requests, exits 0
```

PID 1 has a second special job in Linux: it must "reap" finished child processes, or they stay as **zombies**. Node and Python do not do this. If your app starts child processes (for example Puppeteer or `child_process`), run a tiny init program as PID 1: `docker run --init`, `init: true` in Compose, or install `tini` in the image.

> **Common mistake:** `CMD ["npm", "start"]` in production. It works, but graceful shutdown silently breaks, and every deploy cuts off live requests and WebSocket connections. Run the runtime directly: `CMD ["node", "dist/main.js"]` or `CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0"]`.

> **Real-world example:** In **NOX**, hundreds of devices keep a Socket.IO connection open to the NestJS gateway. With `CMD npm run start:prod`, every deploy killed the API with `SIGKILL`, and all devices reconnected at the same instant, flooding the new container. With the exec form and `app.enableShutdownHooks()`, the old container receives `SIGTERM`, stops accepting connections and closes sockets cleanly, so devices reconnect gradually to the new one.

> **In one line:** Use the exec form so your app is PID 1 and receives `SIGTERM`; `CMD` is a replaceable default, `ENTRYPOINT` is the fixed program.

## 33.9 Layer caching, `.dockerignore` and BuildKit

### How the build cache works

When Docker builds an image, it checks each instruction against its cache. If the instruction is the same as last time **and** the files it uses have not changed, Docker reuses the old layer and prints `CACHED`. The moment one instruction misses the cache, **every instruction after it is rebuilt**.

| Instruction | The cache is reused when |
|---|---|
| `RUN` | The command text is identical (Docker does not know if the internet changed) |
| `COPY` / `ADD` | The command is identical **and** the copied files have the same content (checksums) |
| `ENV`, `ARG`, `WORKDIR` | The values are identical |
| Any instruction | Every instruction before it was also cached |

This rule decides the order of a good Dockerfile: **things that change rarely go first; things that change often go last**.

```text
 BAD ORDER                              GOOD ORDER

 FROM node:24-alpine                    FROM node:24-alpine
 WORKDIR /app                           WORKDIR /app
 COPY . .          ◄── any code edit    COPY package*.json ./
 RUN npm ci        ◄── reinstalls ALL   RUN npm ci       ◄── cached until the
 RUN npm run build     packages            lock file changes
                       (2-3 minutes)    COPY . .         ◄── code edits start
                                        RUN npm run build    here (seconds)
```

```bash
# Build twice and compare. The second build shows CACHED for npm ci.
docker build -t bb-api:dev .
echo "// change" >> src/main.ts
docker build -t bb-api:dev .

# Force a full rebuild when you suspect a stale cache
docker build --no-cache -t bb-api:dev .

# Also re-download the base image if a newer one exists under the same tag
docker build --pull -t bb-api:dev .
```

> **Key idea:** Copy the dependency manifest (`package.json` + `package-lock.json`, `pubspec.yaml`, `requirements.txt`, `uv.lock`), install dependencies, and only then copy the source code. This single habit turns three-minute rebuilds into ten-second rebuilds.

### `.dockerignore`

`docker build .` sends the whole folder (the **build context**) to the Docker daemon before running any instruction. A `.dockerignore` file in the same folder lists what to leave out, using the same pattern syntax as `.gitignore` (Chapter 32).

```text
# .dockerignore (NestJS or Next.js project)
node_modules
dist
.next
coverage
.git
.github
.vscode
*.log
.env
.env.*
!.env.example
Dockerfile*
compose*.yaml
docker-compose*.yml
README.md
```

```text
# .dockerignore (FastAPI project)
.venv
__pycache__
*.pyc
.pytest_cache
.mypy_cache
.git
.env
tests
```

It matters for three reasons:

1. **Speed.** Without it, `node_modules` (often 300 MB or more) is sent to the daemon on every build.
2. **Correctness.** `COPY . .` would overwrite the Linux `node_modules` installed in the image with the macOS or Windows one from your laptop.
3. **Security.** `.env` files and `.git` history would end up inside the image.

> **Common mistake:** Forgetting `.dockerignore` and noticing that the first line of the build output says "transferring context: 812MB". Add the file, rebuild, and the context drops to a few megabytes.

### BuildKit cache mounts

BuildKit is the default builder in current Docker versions. It can keep a folder **between builds** without storing it in the image, which is ideal for package-manager caches.

```dockerfile
# syntax=docker/dockerfile:1
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
# npm's download cache survives between builds, even when the lock file changes
RUN --mount=type=cache,target=/root/.npm npm ci
```

```dockerfile
# The same idea for pip and uv
RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked --no-dev
```

When the lock file changes, the layer is rebuilt, but packages that were already downloaded come from the cache instead of the internet.

### Build secrets

Sometimes the build itself needs a secret: an `.npmrc` with a token for a private npm package, or a key to download a private model. BuildKit can mount a secret file for one `RUN` instruction only. It is never written to a layer.

```dockerfile
# syntax=docker/dockerfile:1
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
# The secret appears at /root/.npmrc during this RUN only
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci
```

```bash
docker build --secret id=npmrc,src=$HOME/.npmrc -t bb-api:dev .
```

> **Difference:** **build secret vs `ARG`.** A value passed with `--build-arg` is stored in the image metadata and history, so anyone who pulls the image can read it. A BuildKit secret mount exists only while one `RUN` step executes and leaves no trace in any layer. Use secret mounts for every credential the build needs.

> **In one line:** Order instructions from least to most frequently changed, exclude junk and secrets with `.dockerignore`, and use BuildKit cache and secret mounts for fast, safe builds.

> **From the past:** In April 2021 the code-coverage company **Codecov** disclosed that attackers had changed its Bash Uploader, a script that a great many CI pipelines downloaded and ran on every build. Codecov said the attackers got in by extracting a credential from the process it used to create one of its Docker images. For about two months the modified script sent the environment variables of customers' CI jobs, which often contain secrets, to a server the attackers controlled. Many companies had to rotate every key their pipelines could see. The lesson for you: anything passed into an image build can end up readable in a layer or a log, so use build secrets instead of `ARG` or `COPY` for credentials, and treat every image as if it were public.

## 33.10 Multi-stage builds: NestJS

### Build tools vs runtime

A TypeScript backend needs the TypeScript compiler, the Nest CLI, type definitions and test tools to **build**. To **run**, it needs only Node.js, the production dependencies and the compiled `dist/` folder. Putting both into one image makes it several times bigger than necessary and ships compilers and dev tools to production.

A **multi-stage build** uses several `FROM` instructions in one Dockerfile. Each `FROM` starts a new **stage** with a clean file system. Later stages copy only the files they need from earlier stages with `COPY --from=<stage>`. Only the **last** stage (or the one you choose with `--target`) becomes the image.

> **The problem it solved:** Before multi-stage builds arrived in Docker 17.05 (2017), teams kept two Dockerfiles: `Dockerfile.build` to compile and `Dockerfile` to run, plus a shell script to copy the build output from one container to the other. Multi-stage builds put the whole pipeline into one file with one command.

> **Analogy:** A multi-stage build is a factory with a workshop and a shipping room. The workshop (build stage) is full of saws, glue and offcuts. Only the finished furniture goes through the door into the shipping room (runtime stage) and onto the lorry. The tools never leave the factory.

### Project structure

```text
bloodbridge-api/
├── src/
│   ├── main.ts               app.listen(3000, '0.0.0.0')
│   ├── app.module.ts
│   └── donors/ ...
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── prisma.config.ts          Prisma 7 CLI configuration (Chapter 31)
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.build.json
├── Dockerfile                the multi-stage build below
├── .dockerignore
└── compose.yaml              the full stack (section 33.22)
```

### The Dockerfile

Chapter 24 (section 24.22) introduced this file. Here is a refined version with cache mounts, labels and an explicit test stage, followed by an explanation of each stage.

```dockerfile
# syntax=docker/dockerfile:1

# ---------- base: shared settings for every stage ----------
FROM node:24-alpine AS base
WORKDIR /app

# ---------- deps: all dependencies, including dev ----------
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

# ---------- build: generate Prisma Client and compile TypeScript ----------
FROM deps AS build
COPY . .
# prisma generate does not connect to the database; a placeholder URL is enough
RUN DATABASE_URL="postgresql://x:x@localhost:5432/x" npx prisma generate
RUN npm run build

# ---------- test: optional stage, used only by CI (docker build --target test) ----------
FROM build AS test
RUN npm run lint && npm test

# ---------- prod-deps: runtime dependencies only ----------
FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

# ---------- runtime: the small image that ships ----------
FROM base AS runtime
ENV NODE_ENV=production PORT=3000
LABEL org.opencontainers.image.source="https://github.com/willaye/bloodbridge-api"
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json healthcheck.js ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=3 \
  CMD ["node", "healthcheck.js"]
CMD ["node", "dist/main.js"]
```

```text
 base ──► deps ──► build ──► test        (CI only: --target test)
  │                  │
  │                  └─► dist/ ───────────────┐
  │                                           ▼
  └──► prod-deps ──► node_modules (prod) ──► runtime  ◄── final image
```

| Stage | Contains | Ends up in the final image? |
|---|---|---|
| `base` | `node:24-alpine` and `WORKDIR` | Yes, as the foundation |
| `deps` | Every dependency, including TypeScript and Jest | No |
| `build` | Source code, generated client, compiled `dist/` | Only `dist/` is copied |
| `test` | Lint and test results | No; the build fails if tests fail |
| `prod-deps` | `node_modules` without dev dependencies | Yes, copied in |
| `runtime` | Node, prod `node_modules`, `dist/`, `package.json` | This **is** the final image |

```bash
docker build -t bloodbridge-api:dev .                 # builds the last stage (runtime)
docker build --target test -t bloodbridge-api:test .  # runs lint and tests inside Docker
docker build --target build -t bloodbridge-api:build .  # has the Prisma CLI for migrations
docker images bloodbridge-api                         # compare sizes
```

BuildKit builds only the stages the target needs, and runs independent stages (`deps` and `prod-deps`) in parallel.

> **Note:** If your generated Prisma Client or another package depends on native libraries, check that the `build` and `runtime` stages use the **same** base image. Mixing `node:24` (Debian, glibc) for the build with `node:24-alpine` (musl) for the runtime is a classic cause of "Error loading shared library" at start-up.

> **Common mistake:** Copying the whole `node_modules` from the `build` stage into the runtime image to "save a step". It brings every dev dependency with it, and the image doubles in size. Install production dependencies in their own stage with `npm ci --omit=dev`, as above.

> **In one line:** A multi-stage build compiles in a heavy stage and copies only the output into a slim runtime stage, so the shipped image has no compilers, source code or dev dependencies.

## 33.11 Multi-stage builds: Next.js with standalone output

Most Next.js apps, including the reader's portfolio, deploy to Vercel without Docker (Chapter 35). You need a Docker image when a client wants to self-host, when the frontend runs next to the API on one VPS, or when the company standard is "everything is a container", as for the **Pillpoint** admin dashboard.

### Standalone output

By default, `next build` produces a `.next/` folder that still expects the whole `node_modules` folder at run time. With **standalone output**, Next.js traces which files the server actually uses and copies only those into `.next/standalone/`, along with a minimal `server.js`. The result needs no `node_modules` install in the runtime image.

```typescript
// next.config.ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Create .next/standalone with a self-contained server.js
  output: 'standalone',
};

export default nextConfig;
```

```text
After `next build` with output: 'standalone':

.next/
├── standalone/
│   ├── server.js         the minimal production server
│   ├── package.json
│   ├── node_modules/     ONLY the packages the server really uses
│   └── .next/            server code (no static files yet)
└── static/               JS/CSS chunks: NOT copied automatically
public/                   images, fonts, robots.txt: NOT copied automatically
```

`public/` and `.next/static/` are not copied into `standalone/` because many teams serve them from a CDN. In a single container, you copy them yourself.

### The Dockerfile

```dockerfile
# syntax=docker/dockerfile:1
FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------- deps ----------
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

# ---------- build ----------
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# NEXT_PUBLIC_* values are inlined into the browser bundle AT BUILD TIME
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
RUN npm run build

# ---------- runtime ----------
FROM base AS runtime
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
# The node user already exists in the official image
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
```

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_URL=https://api.pillpoint.pk \
  -t pillpoint-web:1.0.0 .

docker run --rm -p 3000:3000 pillpoint-web:1.0.0
```

| Line | Why |
|---|---|
| `output: 'standalone'` | Without it, `.next/standalone` does not exist and the `COPY` fails |
| `ARG` then `ENV NEXT_PUBLIC_API_URL` | `next build` replaces `process.env.NEXT_PUBLIC_API_URL` with the literal string in the browser code |
| `HOSTNAME=0.0.0.0` | `server.js` listens on the address in `HOSTNAME`; Docker sets that variable to the container ID, which would make the server listen on a single internal address, so set it explicitly |
| `COPY .next/static` and `public` | Without them, pages load with no CSS, no JavaScript and no images |
| `CMD ["node", "server.js"]` | Runs the standalone server directly; `next start` is not used with standalone output |

> **Difference:** **build-time vs run-time environment variables in Next.js.** Variables starting with `NEXT_PUBLIC_` are copied into the JavaScript sent to browsers during `next build`, so changing them with `docker run -e` later has no effect on client code. Server-only variables (`DATABASE_URL`, `OPENAI_API_KEY`) are read when the server runs, so they belong in `docker run -e` or Compose, never in the image. If one image must serve several environments, fetch public settings from an API route at run time instead of baking them in.

> **Common mistake:** The container starts, the HTML loads, but the page has no styles and the browser console shows 404 errors for `/_next/static/...`. The `.next/static` folder was not copied into the runtime stage. Add the `COPY --from=build /app/.next/static ./.next/static` line.

> **Warning:** Never put a secret in a `NEXT_PUBLIC_` variable. It is visible to every visitor in the browser's developer tools, whether or not you use Docker.

> **In one line:** For Next.js, set `output: 'standalone'`, copy `.next/standalone`, `.next/static` and `public` into a slim stage, and run `node server.js`, remembering that `NEXT_PUBLIC_` values are fixed at build time.

## 33.12 Multi-stage builds: FastAPI

Python has no compile step for your own code, but it often has a heavy install step: some packages need a C compiler to build, and `pip`'s cache adds weight. **ScamShield AI**'s FastAPI service is a good example.

### With pip and a virtual environment

```text
scamshield-api/
├── app/
│   ├── __init__.py
│   ├── main.py            app = FastAPI(); @app.get("/health")
│   ├── routers/
│   └── services/openai_client.py
├── requirements.txt
├── Dockerfile
└── .dockerignore
```

```dockerfile
# syntax=docker/dockerfile:1

# ---------- build: install packages into a virtual environment ----------
FROM python:3.13-slim AS build
# Faster, quieter pip; no .pyc files written during the build
ENV PIP_DISABLE_PIP_VERSION_CHECK=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
RUN python -m venv /opt/venv
# "Activate" the venv for every later step by putting it first on PATH
ENV PATH="/opt/venv/bin:$PATH"
COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt

# ---------- runtime ----------
FROM python:3.13-slim AS runtime
# PYTHONUNBUFFERED: print() and logs appear in `docker logs` immediately
ENV PYTHONUNBUFFERED=1 PATH="/opt/venv/bin:$PATH"
RUN groupadd --system app && useradd --system --gid app --no-create-home app
COPY --from=build /opt/venv /opt/venv
WORKDIR /app
COPY --chown=app:app app ./app
USER app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD ["python", "-c", "import urllib.request as u; u.urlopen('http://localhost:8000/health')"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
```

The virtual environment is a self-contained folder, so copying `/opt/venv` between two stages built `FROM` the same Python image works reliably. If a package needs a compiler, install `build-essential` in the build stage only; the runtime stage never sees it.

`urlopen` raises an exception for HTTP errors and connection failures, so Python exits with a non-zero code and the health check fails, which is exactly what we want. `--proxy-headers` tells uvicorn to trust `X-Forwarded-For` and `X-Forwarded-Proto` from a reverse proxy such as Nginx (Chapter 35), so FastAPI sees the client's real IP and scheme.

### With uv

`uv` (Chapter 26) is much faster than `pip` and installs from a lock file. Its documentation recommends copying the `uv` binary from its official image.

```dockerfile
# syntax=docker/dockerfile:1
FROM python:3.13-slim AS build
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/
# Compile .pyc files for faster start-up; copy files instead of hard-linking from the cache
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
WORKDIR /app
# Install dependencies only (not the project itself), cached until the lock file changes
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked --no-dev --no-install-project
COPY app ./app

FROM python:3.13-slim AS runtime
ENV PYTHONUNBUFFERED=1 PATH="/app/.venv/bin:$PATH"
RUN groupadd --system app && useradd --system --gid app --no-create-home app
WORKDIR /app
COPY --from=build --chown=app:app /app /app
USER app
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

`uv sync` creates the virtual environment at `/app/.venv`, so putting `/app/.venv/bin` on `PATH` makes `uvicorn` available. In production, pin the uv image to a version tag (for example `ghcr.io/astral-sh/uv:0.9`) instead of `latest`, so a new uv release cannot change your build unexpectedly.

### Workers and the OpenAI key

```bash
docker build -t scamshield-api:1.2.0 .

# The key is passed at run time, never written into the image
docker run -d --name scamshield \
  -p 127.0.0.1:8000:8000 \
  -e OPENAI_API_KEY="$OPENAI_API_KEY" \
  scamshield-api:1.2.0 \
  uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2
```

Adding arguments after the image name replaces `CMD`, so the command above runs two uvicorn worker processes.

> **Real-world example:** **ScamShield AI** first used a single-stage `python:3.13` image (the full Debian image with compilers) and weighed over 1 GB. Switching to `python:3.13-slim` with a separate build stage brought it to about a fifth of that, so deploys on Railway pull in seconds and cold starts are shorter. The `OPENAI_API_KEY` is set as a Railway variable, so the image itself can be shared with a teammate safely.

> **Common mistake:** Logs from a Python container appear minutes late or not at all in `docker logs`. Python buffers output when it is not attached to a terminal. Set `ENV PYTHONUNBUFFERED=1`, or use the `logging` module, which flushes each record.

> **In one line:** For FastAPI, install packages into a virtual environment in a build stage, copy that environment into a slim runtime stage, run as a non-root user and start uvicorn on `0.0.0.0` in exec form.

## 33.13 Small and secure images

Image size and security go together. Every package in an image is something to download on each deploy, something that can have a known vulnerability (a **CVE**, a publicly listed security flaw), and a tool an attacker can use if they break in.

### Choosing the base image

| Base | Example | Approximate size | Notes |
|---|---|---|---|
| Full | `node:24`, `python:3.13` | 1 GB or more | Debian with compilers and many tools. Good for build stages only |
| Slim | `node:24-slim`, `python:3.13-slim` | 150 to 250 MB | Trimmed Debian, uses glibc, best compatibility. A safe default |
| Alpine | `node:24-alpine`, `python:3.13-alpine` | 50 to 150 MB | Tiny Alpine Linux with **musl** libc and `apk` |
| Distroless | `gcr.io/distroless/nodejs22-debian12` | Close to slim minus tools | Only the runtime: no shell, no package manager |
| Scratch | `FROM scratch` | 0 MB | Completely empty; for static binaries (Go, Rust) only |

Sizes vary between versions, so check yours with `docker images`.

> **Difference:** **slim vs Alpine.** Both are small. Slim is Debian, which uses the GNU C library (**glibc**), like Ubuntu and most servers. Alpine uses **musl**, a different C library. Pure JavaScript works the same on both. Native packages (`sharp`, `bcrypt`, `argon2`, Python wheels such as `numpy` or `pandas`) need a build for the right C library; most publish musl builds now, but when one does not, it compiles from source on Alpine (slow) or crashes at start-up. For Node, Alpine is usually fine. For Python with data or AI libraries, prefer `-slim`.

> **Difference:** **distroless vs slim.** A distroless image contains your runtime and its libraries but **no shell**, no `apt`, no `ls`. An attacker who gets in finds almost no tools, and scanners report far fewer CVEs. The cost is debugging: `docker exec -it app sh` does not work. Many teams use slim or Alpine for most services and distroless for the most exposed ones.

A distroless Node image has `node` as its entrypoint, so `CMD` lists only the script:

```dockerfile
FROM gcr.io/distroless/nodejs22-debian12 AS runtime
WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# distroless provides a "nonroot" user (UID 65532)
USER nonroot
CMD ["dist/main.js"]
```

The build stages must use a Debian-based Node image (`node:22-slim` here) so that native modules match the distroless runtime's glibc and Node major version.

> **From the past:** In May 2019 researchers at Cisco Talos reported that official **Alpine Linux** Docker images had been published for years with an empty password for the root user. The problem had been fixed once in 2015, then came back by accident in a later build change, and it stayed in many image versions until the report. On its own an empty root password inside a container is rarely exploitable, but combined with software that checks local passwords it could let a normal user become root. The lesson for you: a base image is code someone else wrote, so pin it, scan it and rebuild your images when it is updated.

### Run as a non-root user

By default, a container's process runs as **root (UID 0)** inside the container. Namespaces limit what that root can do, but if an attacker exploits your API, root inside the container can read every file in the image, install tools, and is one kernel bug away from root on the host.

```dockerfile
# Node images: use the built-in user
USER node

# Debian-based images: create one
RUN groupadd --system app && useradd --system --gid app --no-create-home app
USER app

# Alpine-based images: create one
RUN addgroup -S app && adduser -S -G app app
USER app
```

```bash
# Check which user a container runs as
docker run --rm bloodbridge-api:dev id     # uid=1000(node) gid=1000(node)
```

> **Common mistake:** Adding `USER node` and then seeing `EACCES: permission denied` when the app writes to `/app/uploads`. Files copied with plain `COPY` belong to root. Use `COPY --chown=node:node`, create writable folders before switching user (`RUN mkdir -p /app/uploads && chown node:node /app/uploads`), or better, write uploads to a volume or to object storage (Chapter 24).

### Other hardening options

```bash
# A read-only root file system: the app can only write to tmpfs and volumes
docker run --read-only --tmpfs /tmp bloodbridge-api:dev

# Remove all Linux capabilities and forbid gaining new privileges
docker run --cap-drop ALL --security-opt no-new-privileges bloodbridge-api:dev

# Limit resources so one container cannot starve the whole server
docker run --memory 512m --cpus 1 --pids-limit 200 bloodbridge-api:dev
```

> **Looking ahead:** Chainguard, Google with its distroless images, and Docker itself now publish base images that contain little more than the runtime, are rebuilt often and come with a list of their contents. Scanners report fewer vulnerabilities on them because there is less software inside to be vulnerable. Expect minimal, frequently rebuilt base images to become the normal choice for production, and expect security teams to ask why a container ships a full operating system. What to learn now: build the same app on a full, a slim and a distroless base, then compare the image size and the scanner report for each.

### Scanning images for vulnerabilities

```bash
# Docker Scout (built into recent Docker Desktop and CLI)
docker scout quickview bloodbridge-api:dev
docker scout cves bloodbridge-api:dev

# Trivy, a popular open-source scanner (also runs in CI)
trivy image bloodbridge-api:dev
```

A scanner compares every package in the image with vulnerability databases and lists known issues by severity. Fix them by rebuilding on a newer base image (`docker build --pull`), upgrading the affected npm or pip packages, or switching to a smaller base.

### A size and security checklist

| Check | How |
|---|---|
| Multi-stage build | Compilers, dev dependencies and source stay in build stages |
| Small base | `-slim` or `-alpine`, or distroless for exposed services |
| No secrets in layers | `.dockerignore` excludes `.env`; build secrets via `--mount=type=secret` |
| Non-root | `USER node` / `USER app`, files copied with `--chown` |
| Pinned versions | `node:24.x-alpine` or a digest, not `latest` |
| Clean package caches | `--no-cache` (apk), `rm -rf /var/lib/apt/lists/*`, cache mounts |
| Regular rebuilds | Rebuild weekly or on base-image updates to pick up security fixes |
| Scan in CI | Docker Scout or Trivy fails the pipeline on critical CVEs |

```bash
# See where the size comes from, layer by layer
docker history --human --format 'table {{.Size}}\t{{.CreatedBy}}' bloodbridge-api:dev
```

> **Tip:** The open-source tool **dive** (`dive bloodbridge-api:dev`) shows each layer's files interactively and highlights wasted space, such as files added in one layer and deleted in the next.

> **In one line:** Use multi-stage builds on slim, Alpine or distroless bases, run as a non-root user, keep secrets out of layers, pin versions and scan every image in CI.

> **Looking ahead:** Docker can already run in **rootless mode**, where the daemon and its containers run as a normal user, and Podman was designed to work without root from the start. Kubernetes has been adding support for user namespaces, so that root inside a pod maps to an unprivileged user on the node. Expect running without host root to become the default in more tools and platforms, because it limits the damage of container escapes. What to learn now: make every image you build run as a non-root user, and avoid designs that need `--privileged` or access to the Docker socket.

## 33.14 Data: volumes, bind mounts and tmpfs

### The writable layer is temporary

A container's writable layer is deleted with the container. If PostgreSQL stores its data there, `docker rm` deletes your database. Anything that must outlive a container needs a **mount**: storage that lives outside the container and is attached to a path inside it.

```text
                         Container
                  ┌──────────────────────┐
                  │ /app        (image)  │
 named volume ───►│ /var/lib/postgresql/ │   managed by Docker:
 "bb-pgdata"      │   data               │   /var/lib/docker/volumes/
                  │                      │
 bind mount  ────►│ /app/src             │   a folder on YOUR disk:
 ./src            │                      │   ~/projects/bloodbridge/src
                  │                      │
 tmpfs       ────►│ /tmp                 │   RAM only, gone on stop
                  └──────────────────────┘
```

| Type | Where the data lives | Managed by | Typical use |
|---|---|---|---|
| **Named volume** | A folder Docker owns (`/var/lib/docker/volumes/<name>`) | Docker | Database files, uploads, anything that must persist |
| **Bind mount** | Any path on the host you choose | You | Source code during development, config files |
| **tmpfs** | Memory | The kernel | Temporary or sensitive scratch files |

> **Difference:** **volume vs bind mount.** A volume is storage that Docker creates and manages, identified by a name, with the same behaviour on Linux, macOS and Windows. A bind mount maps an exact host path into the container, so both sides see changes instantly. Use **volumes for data** the app owns (PostgreSQL, Redis, uploads) and **bind mounts for files you edit** (source code for hot reload, a local `nginx.conf`).

### Using volumes

```bash
docker volume create bb-pgdata
docker volume ls
docker volume inspect bb-pgdata          # shows the "Mountpoint" on the host

# Short syntax: name:container-path
docker run -d --name bb-postgres -v bb-pgdata:/var/lib/postgresql/data \
  -e POSTGRES_PASSWORD=devpassword postgres:17-alpine

# Long syntax: explicit and harder to get wrong
docker run -d --name bb-redis \
  --mount type=volume,source=bb-redisdata,target=/data redis:7-alpine

docker volume rm bb-pgdata               # only works when no container uses it
```

If the volume is empty when first mounted, Docker copies the image's files at that path into it. A bind mount never does this; it simply hides whatever the image had at that path.

> **Note:** Official images document where their data lives. For `postgres:17` it is `/var/lib/postgresql/data`. From PostgreSQL 18 the official image changed its layout and expects the volume at `/var/lib/postgresql` instead. Read the image's page on Docker Hub when you upgrade a major version, or your data may end up in an unexpected, unmounted folder.

### Using bind mounts

```bash
# Mount the current folder into /app (development)
docker run --rm -it -v "$PWD":/app -w /app node:24-alpine npm test

# Mount a single config file read-only (:ro)
docker run -d -p 80:80 -v "$PWD/nginx.conf":/etc/nginx/nginx.conf:ro nginx:alpine

# The long form refuses to start if the host path does not exist (safer)
docker run --rm --mount type=bind,source="$PWD"/src,target=/app/src,readonly alpine ls /app/src
```

> **Common mistake:** `docker run -v data:/app/data` when you meant the folder `./data`. A value without `/` or `./` at the start is treated as a **volume name**, so Docker silently creates a new empty volume called `data`. Use `./data` or `"$PWD"/data` for bind mounts, or the explicit `--mount type=bind` syntax.

> **Common mistake:** Bind-mounting a file as root-owned and then running the container as a non-root user. The app cannot write to it and fails with "permission denied". On Linux, either match the user (`-u $(id -u):$(id -g)`) or make the mounted folder writable for the container's UID.

### Backing up and restoring a volume

For databases, the correct backup is a **logical dump** made by the database itself (Chapter 29), because copying files while PostgreSQL is writing can produce a corrupt copy.

```bash
# Dump the BloodBridge database from the running container to a file on the host
docker exec bb-postgres pg_dump -U bloodbridge -Fc bloodbridge > bloodbridge.dump

# Restore into a (new) container
docker exec -i bb-postgres pg_restore -U bloodbridge -d bloodbridge --clean < bloodbridge.dump
```

For other volumes (uploads, Redis snapshots), the classic trick is a throwaway container that mounts both the volume and a host folder:

```bash
# Archive the volume into ./backup/uploads.tar.gz
docker run --rm \
  -v bb-uploads:/data:ro \
  -v "$PWD"/backup:/backup \
  alpine tar czf /backup/uploads.tar.gz -C /data .

# Restore it into a new volume
docker run --rm \
  -v bb-uploads-restored:/data \
  -v "$PWD"/backup:/backup:ro \
  alpine tar xzf /backup/uploads.tar.gz -C /data
```

> **Warning:** A Docker volume is not a backup. It lives on the same disk as the server. If the disk fails, the VPS is deleted, or someone runs `docker compose down -v`, the data is gone. Schedule `pg_dump` (Chapter 3 showed a cron script) and copy the dumps to another machine or to object storage.

> **In one line:** Container files disappear with the container; use named volumes for data, bind mounts for files you edit, tmpfs for scratch space, and real database dumps for backups.

## 33.15 Networking between containers

### Network drivers

Every container gets its own network namespace with its own IP address. Docker connects containers through **networks**.

| Driver | What it does | When to use |
|---|---|---|
| `bridge` | A private virtual network on one host; containers get internal IPs | The default; almost everything on one machine |
| `host` | The container uses the host's network directly; no isolation, no `-p` needed | Rare: maximum network performance on Linux |
| `none` | No network at all | Batch jobs that must not reach anything |
| `overlay` | A network spanning several hosts | Docker Swarm clusters |

### The default bridge vs a user-defined bridge

```bash
# Create your own network
docker network create bloodbridge-net

# Start PostgreSQL and the API on it
docker run -d --name db --network bloodbridge-net \
  -e POSTGRES_PASSWORD=devpassword postgres:17-alpine

docker run -d --name api --network bloodbridge-net -p 3000:3000 \
  -e DATABASE_URL=postgresql://postgres:devpassword@db:5432/postgres \
  bloodbridge-api:dev

# Containers on the same user-defined network find each other BY NAME
docker exec api getent hosts db        # 172.18.0.2   db
docker network inspect bloodbridge-net
```

```text
 Host (your laptop or server)
 ┌────────────────────────────────────────────────────────┐
 │  network "bloodbridge-net" (bridge, 172.18.0.0/16)     │
 │                                                        │
 │   ┌──────────────┐  postgresql://db:5432  ┌─────────┐  │
 │   │ api          │ ─────────────────────► │ db      │  │
 │   │ 172.18.0.3   │   Docker's DNS turns   │ .0.2    │  │
 │   │ :3000        │   "db" into 172.18.0.2 │ :5432   │  │
 │   └──────▲───────┘                        └─────────┘  │
 │          │ published: -p 3000:3000     db: no -p, so   │
 │          │                             not reachable   │
 │          │                             from outside    │
 └──────────┼─────────────────────────────────────────────┘
            │
     Browser: http://localhost:3000
```

> **Difference:** **default bridge vs user-defined bridge.** Containers started without `--network` join the default `bridge` network, where they can reach each other only by IP address. A network you create yourself (and every Compose project's network) has a built-in **DNS server**, so containers reach each other by **container or service name**. Always use a user-defined network.

### `localhost` is per container

This is the most important networking rule in Docker:

| From | `localhost` means | To reach PostgreSQL, use |
|---|---|---|
| Your laptop (outside Docker) | Your laptop | `localhost:5432` (if published with `-p`) |
| Inside the `api` container | The `api` container itself | `db:5432` (the service name) |
| Inside a container, to reach a service on your laptop | The container | `host.docker.internal:5432` |

> **Common mistake:** The API in a container has `DATABASE_URL=postgresql://...@localhost:5432/...` and fails with `ECONNREFUSED 127.0.0.1:5432`. Inside the container, `localhost` is the API container, which has no PostgreSQL. Use the service name: `@db:5432` in Docker, and keep `@localhost:5432` in the `.env` you use when running the API directly on your laptop.

`host.docker.internal` works out of the box on Docker Desktop. On Linux, add it yourself with `--add-host=host.docker.internal:host-gateway` (or `extra_hosts` in Compose).

### Ports inside and outside

Containers on the same network talk on the **container port** (`db:5432`) and do not need `-p` at all. Publishing a port with `-p` is only for traffic coming **from outside Docker**: your browser, your Flutter app on a phone, or the internet. In production, only the reverse proxy (Nginx, Caddy or Traefik) publishes ports `80` and `443`; the API, database and Redis publish nothing.

> **Real-world example:** On the **Pillpoint** VPS, Nginx is the only container with published ports (80 and 443). It forwards `/api` to `api:3000` and everything else to `web:3000` over a private network. PostgreSQL has no `ports:` entry at all, so even with a weak firewall it cannot be reached from the internet. The developer connects to it for maintenance through an SSH tunnel (`ssh -L 5432:localhost:5432` to a port published on `127.0.0.1` only) or with `docker exec`.

> **In one line:** Put related containers on a user-defined network so they reach each other by name; `localhost` inside a container means that container, and `-p` is only for traffic from outside Docker.

## 33.16 Environment variables, configuration and secrets

### The twelve-factor rule

The **Twelve-Factor App** guidelines (published by Heroku engineers around 2011) say: store configuration in the **environment**, not in code. One image is built once and then configured differently for development, staging and production through environment variables. Docker follows this idea closely.

```bash
# One at a time
docker run -e NODE_ENV=production -e PORT=3000 bloodbridge-api:1.4.0

# Pass a variable from your shell without writing its value on the command line
export OPENAI_API_KEY=sk-...
docker run -e OPENAI_API_KEY scamshield-api:1.2.0

# Many from a file (KEY=value per line, no "export", no quotes needed)
docker run --env-file .env.docker bloodbridge-api:1.4.0
```

```ini
# .env.docker: values for containers (note "db" and "redis", not localhost)
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://bloodbridge:devpassword@db:5432/bloodbridge
REDIS_URL=redis://redis:6379
JWT_SECRET=change-me-in-real-environments
```

### Where each kind of value belongs

| Kind of value | Example | Where it goes |
|---|---|---|
| Safe default | `NODE_ENV=production`, `PORT=3000` | `ENV` in the Dockerfile |
| Build choice | Node version, `NEXT_PUBLIC_API_URL` | `ARG` + `--build-arg` |
| Per-environment setting | `DATABASE_URL`, `REDIS_URL`, log level | `-e`, `--env-file`, Compose `environment:` |
| Secret | `JWT_SECRET`, `OPENAI_API_KEY`, database password | Runtime env from a secret store, or secret files |
| Build-time credential | Private npm token | `RUN --mount=type=secret` |

> **Warning:** Environment variables are convenient but not invisible. `docker inspect` shows them in plain text to anyone who can run Docker commands on the host, and some libraries print them in crash reports. For high-value secrets, prefer **secret files** mounted into the container, which your app reads at start-up.

### Secret files

Docker Compose (and Docker Swarm and Kubernetes) can mount secrets as files under `/run/secrets/`:

```yaml
# compose.yaml (excerpt)
services:
  api:
    image: bloodbridge-api:1.4.0
    secrets:
      - jwt_secret          # appears as the file /run/secrets/jwt_secret
    environment:
      JWT_SECRET_FILE: /run/secrets/jwt_secret

secrets:
  jwt_secret:
    file: ./secrets/jwt_secret.txt   # a git-ignored file on the host
```

```typescript
// src/config/read-secret.ts
import { readFileSync } from 'node:fs';

// Prefer NAME_FILE (a mounted secret file), fall back to NAME (a plain env var)
export function readSecret(name: string): string {
  const filePath = process.env[`${name}_FILE`];
  if (filePath) {
    return readFileSync(filePath, 'utf8').trim();
  }
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required secret: ${name}`);
  }
  return value;
}
```

The `_FILE` convention is the same one the official `postgres` image uses (`POSTGRES_PASSWORD_FILE`), so your images behave like the official ones. On hosted platforms (Railway, Render, Fly.io) and in CI, you set secrets in the platform's dashboard or secret store and they arrive as normal environment variables.

> **Common mistake:** Committing `.env.docker` with real passwords "because it is only for Docker". It is just as secret as `.env`. Commit a `.env.docker.example` with placeholder values, add the real file to `.gitignore` and `.dockerignore`, and generate strong values with `openssl rand -base64 32`.

> **In one line:** Build one image and configure it at run time: defaults in `ENV`, settings in `-e` or env files, secrets from secret files or a secret store, and nothing sensitive baked into the image.

## 33.17 Docker Compose in depth

### Why Compose

The BloodBridge back end needs an API, a worker, PostgreSQL, Redis and, during development, pgAdmin. Starting them with `docker run` means five long commands with networks, volumes, variables and the right start order, typed correctly every time. **Docker Compose** describes all of that in one YAML file and manages it with short commands.

> **The problem it solved:** In 2013 a small company called Orchard released **Fig**, a tool that started several containers from one YAML file. Docker, Inc. acquired Orchard in 2014 and renamed Fig to **Docker Compose**. The first version was a Python program called `docker-compose` (with a hyphen). **Compose v2**, rewritten in Go, became a plugin of the Docker CLI, so the command is now `docker compose` (with a space). The file format is now an open standard, the **Compose Specification**.

> **Analogy:** Back at the port, Compose is the **harbour master**. You give the harbour master one plan ("these five boxes, connected like this, the database box first") and they unload, connect and start everything in the right order. When the ship leaves, one command clears the whole quay.

> **Difference:** **Dockerfile vs Compose file.** A Dockerfile describes how to **build one image**. A Compose file describes how to **run several containers together**: which images, which ports, volumes, networks, variables and start order. A Compose service can build its image from a Dockerfile (`build:`) or use a ready-made image (`image:`).

> **Difference:** **`docker compose` vs `docker-compose`.** `docker-compose` (hyphen) is the old, Python-based Compose v1, which no longer receives updates. `docker compose` (space) is the current Compose v2 plugin. Tutorials use both; type the space version.

### The file and its top-level keys

The preferred file name is `compose.yaml`. Compose also finds `compose.yml`, `docker-compose.yaml` and `docker-compose.yml`.

```yaml
# compose.yaml: the top-level keys
name: bloodbridge          # project name (default: the folder name)

services: {}               # the containers to run (required)
volumes: {}                # named volumes used by services
networks: {}               # custom networks (a default one is always created)
secrets: {}                # secret files mounted under /run/secrets
configs: {}                # non-secret config files mounted into containers
```

> **Note:** Old Compose files start with `version: "3.8"`. Current Compose ignores this field and prints a warning that it is obsolete. Leave it out of new files.

### A service, field by field

```yaml
services:
  api:
    build:
      context: .                     # folder sent as the build context
      dockerfile: Dockerfile         # default name; change for Dockerfile.dev etc.
      target: runtime                # which stage of a multi-stage build
      args:
        APP_VERSION: 1.4.0           # build arguments (ARG)
    image: bloodbridge-api:local     # name to tag the built image with
    command: ["node", "dist/main.js"]   # overrides CMD
    ports:
      - "3000:3000"                  # host:container, like -p
    expose:
      - "3000"                       # documentation only, like EXPOSE
    environment:                     # variables, like -e
      NODE_ENV: production
      DATABASE_URL: postgresql://bloodbridge:${POSTGRES_PASSWORD}@db:5432/bloodbridge
    env_file:
      - .env.docker                  # variables from a file, like --env-file
    volumes:
      - uploads:/app/uploads         # named volume
      - ./config/app.json:/app/config/app.json:ro   # bind mount, read-only
    networks:
      - backend
    depends_on:
      db:
        condition: service_healthy   # wait for the db health check to pass
    healthcheck:
      test: ["CMD", "node", "healthcheck.js"]
      interval: 15s
      timeout: 3s
      retries: 3
      start_period: 20s
    restart: unless-stopped          # restart policy, like --restart
    init: true                       # tiny init as PID 1, like --init
    deploy:
      resources:
        limits:
          memory: 512m               # like --memory
          cpus: "1.0"                # like --cpus
```

| Field | `docker run` equivalent | Notes |
|---|---|---|
| `image` | the image argument | With `build`, it is the name given to the built image |
| `build` | `docker build` | Short form: `build: .` |
| `command` / `entrypoint` | arguments after the image / `--entrypoint` | Override `CMD` / `ENTRYPOINT` |
| `ports` | `-p` | Always quote them: `"3000:3000"` |
| `environment` | `-e` | Map (`KEY: value`) or list (`- KEY=value`) |
| `env_file` | `--env-file` | Several files allowed; later files win |
| `volumes` | `-v` | Named volumes must also be listed under top-level `volumes:` |
| `networks` | `--network` | Without it, services join the project's `default` network |
| `depends_on` | none | Start order and readiness conditions |
| `healthcheck` | `--health-*` / `HEALTHCHECK` | Overrides the image's health check |
| `restart` | `--restart` | `no`, `always`, `on-failure`, `unless-stopped` |
| `profiles` | none | The service starts only when its profile is enabled |
| `container_name` | `--name` | Avoid it: it blocks scaling and clashes between projects |

> **Tip:** Quote port mappings (`"5432:5432"`). YAML 1.1 reads unquoted numbers separated by a colon, such as `22:22`, as base-60 numbers in some parsers, which produces baffling errors. Quoting is a habit that costs nothing.

### Service names are host names

Compose creates a network called `<project>_default` and attaches every service to it. Each service is reachable by its **service name**, so the API connects to `db:5432` and `redis:6379`. Container names (`bloodbridge-api-1`) are generated automatically from the project name, service name and an index.

### `depends_on` and health checks

```yaml
services:
  api:
    depends_on:
      db:
        condition: service_healthy              # wait until db is healthy
      redis:
        condition: service_started              # just wait until it has started
      migrate:
        condition: service_completed_successfully   # wait until it ran and exited 0
```

| Condition | Waits until |
|---|---|
| `service_started` | The container has started (the default with the short list syntax) |
| `service_healthy` | The dependency's health check reports `healthy` |
| `service_completed_successfully` | The dependency has run to the end and exited with code 0 |

> **Common mistake:** Writing `depends_on: [db]` and expecting the API to wait for PostgreSQL to be ready. The short form only waits for the database **container to start**, which happens a few seconds before PostgreSQL accepts connections, so Prisma fails with "Can't reach database server" on the first start. Add a `healthcheck` with `pg_isready` to the database and use `condition: service_healthy`.

> **Note:** `depends_on` only controls the order in which Compose starts things. If the database restarts later, the API must reconnect by itself. Write your app to retry connections; do not rely on start order alone.

### Variables: `.env` interpolation vs `env_file`

Compose has two different features that both involve files called `.env`, which confuses almost everyone at first.

```ini
# .env (next to compose.yaml): read by COMPOSE to fill in ${...} in the YAML
POSTGRES_PASSWORD=devpassword
API_PORT=3000
```

```yaml
services:
  api:
    ports:
      - "${API_PORT:-3000}:3000"      # 3000 if API_PORT is unset or empty
    environment:
      DB_PASSWORD: ${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}
    env_file:
      - .env.docker                   # read and passed INTO the container
```

| Syntax | Meaning |
|---|---|
| `${VAR}` | The value of `VAR` from your shell or `.env` |
| `${VAR:-default}` | `default` if `VAR` is unset or empty |
| `${VAR-default}` | `default` only if `VAR` is unset |
| `${VAR:?message}` | Stop with `message` if `VAR` is unset or empty |
| `$$` | A literal `$` (for example in a command) |

> **Difference:** **the `.env` file vs `env_file:`.** The `.env` file next to `compose.yaml` is read by **Compose itself** to fill `${...}` placeholders in the YAML; its values are not automatically given to containers. `env_file:` lists files whose variables are **passed into the container** as its environment. Use `.env` for Compose settings (ports, image tags, passwords referenced in the YAML) and `env_file` for the app's configuration.

```bash
# Print the final configuration with every variable filled in.
# The best way to debug "why is this value wrong?"
docker compose config
```

### Volumes and networks in Compose

```yaml
services:
  db:
    image: postgres:17-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - backend

  api:
    networks:
      - backend
      - frontend

  web:
    networks:
      - frontend          # web can reach api, but NOT db

volumes:
  pgdata: {}              # created as bloodbridge_pgdata

networks:
  backend: {}
  frontend: {}
```

Splitting networks limits what each container can reach. If the web frontend is compromised, it still cannot talk to the database directly.

### Profiles

```yaml
services:
  pgadmin:
    image: dpage/pgadmin4
    profiles: ["tools"]        # not started by a plain "docker compose up"
```

```bash
docker compose up -d                     # starts every service without a profile
docker compose --profile tools up -d     # also starts pgadmin
```

Profiles keep optional helpers (pgAdmin, Mailpit, a load-test runner) in the same file without starting them every time.

### Override files

Compose automatically merges `compose.yaml` with `compose.override.yaml` if it exists. Use the base file for what every environment shares and an override for development.

```text
compose.yaml            shared: services, images, volumes, health checks
compose.override.yaml   development: bind mounts, dev target, debug ports
                        (merged automatically by "docker compose up")
compose.prod.yaml       production: restart policies, limits, no dev tools
                        (used with: -f compose.yaml -f compose.prod.yaml)
```

```bash
docker compose up -d                                         # base + override
docker compose -f compose.yaml -f compose.prod.yaml up -d    # base + prod only
```

When files are merged, single values (such as `command`) are replaced, while lists such as `ports` and maps such as `environment` are combined.

### The everyday Compose commands

```bash
docker compose up -d              # create and start everything in the background
docker compose up -d --build      # rebuild images first (after Dockerfile or dependency edits)
docker compose ps                 # status and health of each service
docker compose logs -f api        # follow one service's logs
docker compose logs --tail 50     # the last 50 lines of every service
docker compose exec api sh        # shell in the running api container
docker compose exec db psql -U bloodbridge   # psql in the db container
docker compose run --rm api node dist/scripts/seed.js   # one-off command in a NEW container
docker compose restart api        # restart one service
docker compose stop               # stop containers, keep them
docker compose down               # stop and REMOVE containers and networks (volumes kept)
docker compose down -v            # ... and delete named volumes (DATA!)
docker compose pull               # pull newer versions of the images
docker compose build api          # build one service's image
docker compose config             # the merged, interpolated configuration
docker compose up -d --scale worker=3   # run three worker containers
```

> **Difference:** **`docker compose exec` vs `docker compose run`.** `exec` runs a command in the **already running** container of a service. `run` starts a **new, temporary** container for the service (with the same configuration), which is ideal for one-off tasks such as migrations, seeds and tests. Add `--rm` so the temporary container is deleted afterwards.

> **Difference:** **`docker compose stop` vs `docker compose down`.** `stop` stops the containers but keeps them, so `start` brings them back exactly as they were. `down` removes the containers and the network; the next `up` creates new ones. Both keep your named volumes. Only `down -v` deletes volumes.

> **Warning:** `docker compose down -v` deletes every named volume of the project, including your PostgreSQL data. It is useful for resetting a development database, and a disaster if you type it on a server. On production servers, consider marking important volumes as `external: true` (created once with `docker volume create`), so Compose never deletes them.

> **In one line:** Compose describes a multi-container system in `compose.yaml`, gives every service a DNS name, starts things in order with health-check conditions, and is managed with `up`, `logs`, `exec`, `run` and `down`.

## 33.18 Developing with containers and hot reload

There are two good ways to develop with Docker. Choose per project.

| Approach | What runs in Docker | Pros | Cons |
|---|---|---|---|
| **Services only** | PostgreSQL, Redis, pgAdmin | Fastest reload, IDE and debugger work normally | Node/Python must be installed on the laptop |
| **Everything** | Services **and** the API with hot reload | Identical environment for the whole team | File watching and performance need care, especially on macOS/Windows |

### Approach 1: services in Docker, code on the host

This is the most common setup for NestJS and FastAPI development, and it is what the BloodBridge README uses.

```yaml
# compose.yaml (development services only)
services:
  db:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: bloodbridge
      POSTGRES_PASSWORD: devpassword
      POSTGRES_DB: bloodbridge
    ports:
      - "127.0.0.1:5432:5432"         # reachable from your laptop only
    volumes:
      - pgdata:/var/lib/postgresql/data
  redis:
    image: redis:7-alpine
    ports:
      - "127.0.0.1:6379:6379"
volumes:
  pgdata: {}
```

```bash
docker compose up -d                      # database and cache
npx prisma migrate dev                    # the API on the host talks to localhost:5432
npm run start:dev                         # normal Nest watch mode, normal debugger
```

### Approach 2: the API inside a container with hot reload

Add a development stage to the Dockerfile. It reuses `deps`, so it has all dev dependencies.

```dockerfile
# Dockerfile: add after the "deps" stage
FROM deps AS dev
ENV NODE_ENV=development
# Source code arrives through a bind mount or "watch"; start Nest in watch mode
CMD ["npm", "run", "start:dev"]
```

Using `npm run` here is acceptable because graceful shutdown does not matter in development.

#### Option A: bind mount the source

```yaml
# compose.override.yaml (development only)
services:
  api:
    build:
      context: .
      target: dev
    volumes:
      - ./src:/app/src                # your edits appear inside the container instantly
      - ./prisma:/app/prisma
    ports:
      - "3000:3000"
      - "127.0.0.1:9229:9229"         # Node inspector for debugging (section 33.19)
    environment:
      DATABASE_URL: postgresql://bloodbridge:devpassword@db:5432/bloodbridge
```

Mounting only `src` and `prisma`, not the whole project, keeps the container's own Linux `node_modules` intact.

> **Common mistake:** Mounting the whole project with `- .:/app`. The host folder hides everything the image had in `/app`, including the Linux `node_modules` installed during the build. The container then uses your macOS or Windows `node_modules` (or none at all) and fails with "Cannot find module" or native-module errors. Mount only the source folders, or add an anonymous volume `- /app/node_modules` after the bind mount so the image's `node_modules` stays visible.

#### Option B: Compose Watch

**Compose Watch** watches files on the host and **syncs** them into the running container, or rebuilds the image when dependency files change. Because the files are really written inside the container, the watcher inside (Nest, Next.js, uvicorn `--reload`) sees normal file events, which avoids the slow and unreliable file events of bind mounts on macOS and Windows.

```yaml
# compose.override.yaml (alternative to bind mounts)
services:
  api:
    build:
      context: .
      target: dev
    develop:
      watch:
        - action: sync                # copy changed files into the container
          path: ./src
          target: /app/src
        - action: rebuild             # rebuild the image when dependencies change
          path: package-lock.json
        - action: sync+restart        # copy the file, then restart the container
          path: ./prisma/schema.prisma
          target: /app/prisma/schema.prisma
```

```bash
docker compose watch          # start the services and watch for changes
# or: docker compose up --watch
```

| Watch action | What happens | Use for |
|---|---|---|
| `sync` | Copies changed files into the container | Source files when the app has its own hot reload |
| `rebuild` | Rebuilds the image and recreates the container | `package-lock.json`, `requirements.txt`, the Dockerfile |
| `sync+restart` | Copies files, then restarts the container | Config files read only at start-up |

### FastAPI with reload

```yaml
# compose.override.yaml for ScamShield AI
services:
  api:
    build:
      context: .
      target: build                   # the stage with the virtual environment
    command: ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
    volumes:
      - ./app:/app/app
    ports:
      - "8000:8000"
    env_file:
      - .env
```

### Connecting a Flutter app to an API in Docker

The API container publishes port 3000 on the host. How the Flutter app reaches it depends on where the app runs:

| Flutter runs on | Base URL |
|---|---|
| Flutter web or desktop on the same laptop | `http://localhost:3000` |
| Android emulator | `http://10.0.2.2:3000` (the emulator's alias for the host) |
| iOS simulator | `http://localhost:3000` |
| A real phone on the same Wi-Fi | `http://<laptop LAN IP>:3000`, with the port published on `0.0.0.0` |

> **Real-world example:** For **BloodBridge**, the team runs `docker compose up -d` for PostgreSQL, Redis and the API, and the Flutter developer passes the base URL with `flutter run --dart-define=API_URL=http://10.0.2.2:3000` (Chapter 20). The backend developer instead runs only `db` and `redis` in Docker and the API on the host for faster debugging. Both use the same Compose file.

> **In one line:** In development, either run only databases in Docker and the code on your host, or run the code in a `dev` stage with bind mounts or Compose Watch for hot reload.

> **Looking ahead:** The **Dev Container** specification, started by Microsoft for VS Code and also used by GitHub Codespaces, describes a whole development environment in a file stored in the repository. At the same time, AI coding agents increasingly run their commands inside throwaway containers, so a mistake or a bad package cannot touch the developer's real machine. Expect "open the repository and get a ready environment in a container" to become normal for teams, and expect containers to become the standard sandbox for automated tools. What to learn now: write a Compose file and a dev stage that let a new teammate run your project with one command.

## 33.19 Debugging containers

When a container misbehaves, work through the same questions in order: **Is it running? What did it say? What does it see? Can it reach its neighbours?**

### Step 1: is it running, and how did it exit?

```bash
docker compose ps                                  # status, health, ports
docker ps -a --filter name=api                     # also shows "Exited (137) 2 minutes ago"
docker inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}} {{.State.Error}}' bloodbridge-api-1
docker inspect -f '{{json .State.Health}}' bloodbridge-api-1   # the last health check outputs
```

| Exit code | Usual meaning |
|---|---|
| `0` | The process finished normally (fine for jobs; wrong for a server that should keep running) |
| `1` | The application threw an error at start-up: read the logs |
| `126` | The command was found but is not executable (missing `chmod +x`) |
| `127` | Command not found: wrong `CMD`, missing binary, or a Windows line ending in a script |
| `137` | Killed with `SIGKILL` (128 + 9): out of memory (`OOMKilled: true`) or `docker kill` |
| `139` | Segmentation fault (128 + 11): often a native module built for the wrong platform |
| `143` | Stopped with `SIGTERM` (128 + 15): a normal `docker stop` |

> **Tip:** Exit codes above 128 mean "killed by a signal", and the signal number is the code minus 128. `137` is signal 9 (`SIGKILL`) and `143` is signal 15 (`SIGTERM`). Chapter 3 lists the signals.

### Step 2: what did it say?

```bash
docker compose logs --tail 100 api
docker compose logs -f --timestamps api db
docker events --filter container=bloodbridge-api-1   # start, die, health_status, oom events
```

A container that exits instantly often prints its error in the first few lines. Run it in the foreground to see everything:

```bash
docker compose up api              # no -d: logs stream to your terminal
```

### Step 3: what does it see?

```bash
docker compose exec api sh         # look around inside a running container
  ls -la /app /app/dist            # did the build output end up where CMD expects it?
  env | sort                       # are the variables what you think they are?
  id                               # which user am I?
  cat /etc/os-release              # which base image?

# The container keeps crashing, so exec is impossible: start a shell instead of the app
docker compose run --rm --entrypoint sh api

# Distroless image with no shell: inspect the file system from outside
docker create --name tmp bloodbridge-api:dev
docker export tmp | tar -t | grep dist/main.js
docker rm tmp
```

### Step 4: can it reach its neighbours?

```bash
# Does the name resolve and does the port answer?
docker compose exec api getent hosts db
docker compose exec api nc -zv db 5432        # BusyBox nc on Alpine images

# A full network toolbox attached to the same network as the API
docker run --rm -it --network bloodbridge_default nicolaka/netshoot
  dig db
  curl -v http://api:3000/api/v1/health/live
```

### Attaching a debugger to Node in a container

```yaml
# compose.override.yaml
services:
  api:
    command: ["node", "--inspect=0.0.0.0:9229", "dist/main.js"]
    ports:
      - "127.0.0.1:9229:9229"      # never publish the inspector to the network
```

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "attach",
      "name": "Attach to API in Docker",
      "address": "localhost",
      "port": 9229,
      "localRoot": "${workspaceFolder}",
      "remoteRoot": "/app",
      "sourceMaps": true
    }
  ]
}
```

Save the JSON as `.vscode/launch.json`, start the stack, and choose "Attach to API in Docker" in VS Code's Run and Debug panel. `localRoot` and `remoteRoot` map your project folder to `/app` in the container, so breakpoints in `src/donors/donors.service.ts` work through the source maps that `nest build` produces.

> **Warning:** The Node inspector gives anyone who can connect full code execution in your process. Bind it to `127.0.0.1` on the host as above, and never enable `--inspect` in a production image.

### Common problems and their fixes

| Symptom | Likely cause | Fix |
|---|---|---|
| `port is already allocated` | Another container or local service uses the host port | `docker ps`, `lsof -i :5432`; stop it or change the host port |
| `ECONNREFUSED 127.0.0.1:5432` | Using `localhost` inside a container | Use the service name (`db`) |
| `Cannot find module '/app/dist/main.js'` | Build output is elsewhere (for example `dist/src/main.js`) | `docker compose run --rm --entrypoint sh api`, then `ls dist` |
| `exec format error` | Image built for another CPU (arm64 vs amd64) | Build for the server's platform (section 33.20) |
| `EACCES: permission denied` | Non-root user writing to root-owned files | `COPY --chown`, `chown` folders, or use volumes |
| Container restarts forever | App crashes at start-up; restart policy restarts it | `docker compose logs api`; run without `-d` |
| Changes do not appear | Old image or cache | `docker compose up -d --build`; `--no-cache` if needed |
| Out of disk space | Old images, volumes and build cache | `docker system df`, then prune carefully |

> **Common mistake:** Editing files inside a running container with `docker exec` to "fix" production. The fix lives only in that container's writable layer and disappears on the next deploy or restart from a new container. Change the code or Dockerfile, rebuild, and redeploy.

> **In one line:** Debug containers in order: status and exit code, logs, a shell inside (or `run --entrypoint sh`), then network checks by service name.

## 33.20 Registries and Docker in CI

### Pushing an image by hand

```bash
# Docker Hub
docker login                                     # username + access token
docker tag bloodbridge-api:dev willaye/bloodbridge-api:1.4.0
docker push willaye/bloodbridge-api:1.4.0

# GitHub Container Registry: log in with a personal access token (scope: write:packages)
echo "$GHCR_TOKEN" | docker login ghcr.io -u willaye --password-stdin
docker tag bloodbridge-api:dev ghcr.io/willaye/bloodbridge-api:1.4.0
docker push ghcr.io/willaye/bloodbridge-api:1.4.0

# On the server
docker pull ghcr.io/willaye/bloodbridge-api:1.4.0
```

`--password-stdin` reads the token from standard input, so it never appears in your shell history or in the process list.

> **Difference:** **Docker Hub vs GHCR.** Docker Hub is the default public registry where official images live; it limits how often anonymous and free users can pull. GHCR lives next to your GitHub repositories, uses GitHub permissions, and lets GitHub Actions push with the built-in `GITHUB_TOKEN`. For your own projects on GitHub, GHCR is usually the simplest choice; for widely shared public images, Docker Hub is where people look first.

> **From the past:** In November 2020 **Docker, Inc.** began enforcing pull rate limits on Docker Hub for anonymous and free users. Many CI pipelines pulled base images such as `node` or `postgres` anonymously on every run, often from shared cloud runners whose IP addresses many customers had in common, and builds in many companies started failing with "toomanyrequests" errors. Teams fixed it by logging in to Docker Hub in CI, caching images or copying their base images to another registry. The lesson for you: a free public registry is a service with its own rules and limits, so authenticate your pulls and know where every image in your pipeline comes from.

### CPU architectures and multi-platform images

An image is built for one CPU architecture. A MacBook with Apple Silicon builds `linux/arm64` images; most cloud servers and VPSs are `linux/amd64`. Running an arm64 image on an amd64 server fails with `exec format error`.

```bash
# Check an image's architecture
docker image inspect -f '{{.Os}}/{{.Architecture}}' bloodbridge-api:dev

# Build for the server's platform from a Mac
docker build --platform linux/amd64 -t bloodbridge-api:1.4.0 .

# Build ONE image reference that contains both platforms and push it
docker buildx build --platform linux/amd64,linux/arm64 \
  -t ghcr.io/willaye/bloodbridge-api:1.4.0 --push .
```

A multi-platform image is a **manifest list**: one tag that points to a separate image per architecture. Each machine automatically pulls the variant that matches its CPU. Building the non-native platform uses emulation (QEMU), which is slower, so CI builds usually target only the platforms you actually deploy to.

### Building and pushing in GitHub Actions

Chapter 34 (CI/CD with GitHub Actions) covers workflows in depth. This workflow is the standard Docker part: test inside the image, then build and push to GHCR with layer caching, tagged with the commit SHA.

```yaml
# .github/workflows/docker.yml
name: docker

on:
  push:
    branches: [main]
    tags: ['v*']

permissions:
  contents: read
  packages: write          # lets GITHUB_TOKEN push to ghcr.io

jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: docker/setup-buildx-action@v3

      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      # Run lint and tests inside the "test" stage; the job fails if they fail
      - uses: docker/build-push-action@v6
        with:
          context: .
          target: test
          cache-from: type=gha
          cache-to: type=gha,mode=max

      # Compute tags: sha-3f9c2ab on every push, 1.4.0 for a v1.4.0 Git tag
      - id: meta
        uses: docker/metadata-action@v5
        with:
          images: ghcr.io/${{ github.repository }}
          tags: |
            type=sha
            type=semver,pattern={{version}}

      - uses: docker/build-push-action@v6
        with:
          context: .
          target: runtime
          platforms: linux/amd64
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

| Piece | Job |
|---|---|
| `setup-buildx-action` | Sets up BuildKit with features such as cache export and multi-platform builds |
| `login-action` | Logs in to GHCR with the workflow's temporary token |
| `metadata-action` | Turns the Git commit and tag into image tags and OCI labels |
| `build-push-action` | Runs `docker buildx build`, optionally pushing |
| `cache-from/to: type=gha` | Stores layer cache in GitHub Actions' cache, so later runs reuse `npm ci` layers |

> **Tip:** Action major versions (`@v4`, `@v6`) change over time. Check each action's README for its current major version when you set up a new workflow, and let Dependabot (Chapter 34) keep them updated.

> **Real-world example:** For **NOX**, every merge to `main` builds `ghcr.io/<org>/nox-api:sha-<commit>` and runs the tests inside the `test` stage. The deploy job on the VPS runs `docker compose pull && docker compose up -d` with that exact tag. When a release broke alert delivery, rolling back meant changing one tag to the previous commit's SHA and running the same two commands, which took under a minute.

> **In one line:** Tag images with versions or commit SHAs, push them to a registry such as GHCR, build for the server's CPU architecture, and let CI test and push the same image that production runs.

> **Looking ahead:** BuildKit can already attach a **software bill of materials** (SBOM, a list of every package in the image) and **provenance** (a record of how and where the image was built) to the images it pushes, and GitHub can create signed attestations for them. Expect registries, cloud platforms and large customers to start requiring these records, and to refuse images they cannot trace back to a trusted build. What to learn now: turn on SBOM and provenance in your build workflow, and learn how to verify an image's attestation before you deploy it.

## 33.21 Kubernetes overview, and when you need it

Docker Compose runs containers on **one** machine. When you need many machines, automatic replacement of failed containers across them, rolling updates and autoscaling, you need a **container orchestrator**. The standard one is **Kubernetes** (often written **K8s**).

> **The problem it solved:** Google ran its services in containers for years with an internal system called **Borg**. In 2014 Google released **Kubernetes**, an open-source orchestrator inspired by Borg, and in 2015 donated it to the newly formed **Cloud Native Computing Foundation (CNCF)**. Kubernetes answered the questions Docker alone did not: which of my 50 servers should run this container, what happens when a server dies, and how do I update 30 copies without downtime?

### The core objects

| Object | What it is | Compose equivalent |
|---|---|---|
| **Cluster** | A group of machines (**nodes**) run by a **control plane** | One Docker host |
| **Pod** | The smallest unit: one or more containers that share a network and storage | One container |
| **Deployment** | Keeps N identical pods running and performs rolling updates | A service with `--scale` and `restart` |
| **Service** | A stable name and virtual IP that load-balances across pods | The service name in DNS |
| **Ingress** | HTTP routing from the internet to services (host names, paths, TLS) | An Nginx container with `ports: 80, 443` |
| **ConfigMap / Secret** | Configuration and secrets injected as env vars or files | `environment`, `env_file`, `secrets` |
| **PersistentVolumeClaim** | A request for durable storage | A named volume |
| **Namespace** | A folder-like group of objects in one cluster | A Compose project |

```yaml
# k8s/api.yaml: three replicas of the BloodBridge API behind one Service
apiVersion: apps/v1
kind: Deployment
metadata:
  name: bloodbridge-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: bloodbridge-api
  template:
    metadata:
      labels:
        app: bloodbridge-api
    spec:
      containers:
        - name: api
          image: ghcr.io/willaye/bloodbridge-api:1.4.0
          ports:
            - containerPort: 3000
          envFrom:
            - secretRef:
                name: bloodbridge-api-secrets   # DATABASE_URL, JWT_SECRET, ...
          readinessProbe:                        # only send traffic when ready
            httpGet:
              path: /api/v1/health/ready
              port: 3000
          livenessProbe:                         # restart the container if this fails
            httpGet:
              path: /api/v1/health/live
              port: 3000
          resources:
            requests: { cpu: 250m, memory: 256Mi }
            limits: { memory: 512Mi }
---
apiVersion: v1
kind: Service
metadata:
  name: bloodbridge-api
spec:
  selector:
    app: bloodbridge-api                         # send traffic to pods with this label
  ports:
    - port: 80
      targetPort: 3000
```

```bash
kubectl apply -f k8s/api.yaml          # create or update the objects (declarative)
kubectl get pods                       # three pods running
kubectl logs deploy/bloodbridge-api    # logs from one of the pods
kubectl rollout status deploy/bloodbridge-api
kubectl rollout undo deploy/bloodbridge-api    # roll back to the previous version
```

You can practise locally with **kind** (Kubernetes in Docker), **minikube** or **k3d**, or with the Kubernetes option in Docker Desktop. In the cloud, managed services (Amazon EKS, Google GKE, Azure AKS, DigitalOcean Kubernetes) run the control plane for you.

> **Difference:** **Docker Compose vs Kubernetes.** Compose runs a set of containers on one host, from one simple file, and is ideal for development and small production systems. Kubernetes runs containers across a cluster of machines, with self-healing, rolling updates, autoscaling and service discovery, at the cost of much more complexity and operational work. Both run the same OCI images, so moving from one to the other does not require changing your Dockerfiles.

### Do you need Kubernetes?

| Situation | Good choice |
|---|---|
| Portfolio, small client sites | Vercel, or a PaaS (Railway, Render, Fly.io); no orchestrator |
| One app with a database, modest traffic | A PaaS, or Docker Compose on one VPS |
| Several services, a small team, uptime matters | A PaaS, or managed container services (Cloud Run, AWS ECS/Fargate) |
| Many services, several teams, strict scaling needs | Managed Kubernetes |

> **Key idea:** Kubernetes solves the problems of running many containers across many machines. If you do not have those problems yet, it adds cost and complexity without benefit. Learn the concepts, because job interviews ask about them, but ship NOX, BloodBridge and client projects on Compose or a PaaS until scale actually demands more.

> **In one line:** Kubernetes orchestrates containers across a cluster with pods, deployments and services; reach for it when one machine and Compose are no longer enough.

> **From the past:** In 2018 the cloud security company RedLock reported that attackers had found a **Kubernetes** administration console belonging to **Tesla** that was not protected by a password. Inside the cluster they found access keys for Tesla's Amazon Web Services account, and they used Tesla's computing power to mine cryptocurrency while hiding their traffic to avoid detection. Tesla fixed the problem quickly after the report. The lesson for you: an orchestrator controls every container and often holds cloud credentials, so its dashboards and APIs must never face the internet without strong authentication.

## 33.22 Putting it all together: the BloodBridge back end in Compose

This section assembles everything into one working stack: the NestJS API, a BullMQ worker, a one-off migration job, PostgreSQL, Redis and pgAdmin. The same files run on a laptop and, with a production override, on a VPS.

### The files

```text
bloodbridge-api/
├── src/                        NestJS source (main.ts, worker.ts, modules)
├── prisma/                     schema.prisma, migrations/
├── prisma.config.ts
├── healthcheck.js              used by HEALTHCHECK (section 33.8)
├── Dockerfile                  multi-stage: base, deps, build, test,
│                               prod-deps, runtime, dev (sections 33.10, 33.18)
├── .dockerignore
├── compose.yaml                the shared stack (below)
├── compose.override.yaml       development: dev target, hot reload, pgAdmin
├── compose.prod.yaml           production: registry image, limits, no ports
├── .env                        Compose variables (git-ignored)
├── .env.example                committed template
└── pgadmin/servers.json        pre-registers the database in pgAdmin
```

### `.env` for Compose

```ini
# .env (git-ignored). Read by Compose for ${...} in compose.yaml
POSTGRES_PASSWORD=devpassword
JWT_SECRET=dev-only-secret-change-me
PGADMIN_PASSWORD=admin
API_IMAGE=bloodbridge-api:local
```

### `compose.yaml`

```yaml
# compose.yaml: the whole BloodBridge back end
name: bloodbridge

x-api-env: &api-env                       # a YAML anchor: shared settings, reused below
  NODE_ENV: production
  DATABASE_URL: postgresql://bloodbridge:${POSTGRES_PASSWORD:?set it in .env}@db:5432/bloodbridge
  REDIS_URL: redis://redis:6379
  JWT_SECRET: ${JWT_SECRET:?set it in .env}

services:
  db:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: bloodbridge
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: bloodbridge
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U bloodbridge -d bloodbridge"]
      interval: 5s
      timeout: 3s
      retries: 10
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    command: ["redis-server", "--appendonly", "yes"]   # persist queued jobs
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10
    restart: unless-stopped

  migrate:                                # runs once, then exits
    build:
      context: .
      target: build                       # this stage still has the Prisma CLI
    command: ["npx", "prisma", "migrate", "deploy"]
    environment: *api-env
    depends_on:
      db:
        condition: service_healthy
    restart: "no"

  api:
    build:
      context: .
      target: runtime
    image: ${API_IMAGE:-bloodbridge-api:local}
    environment: *api-env
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
      migrate:
        condition: service_completed_successfully
    init: true
    restart: unless-stopped

  worker:                                 # same image, different command
    build:
      context: .
      target: runtime                     # same build as api: the cache makes it instant
    image: ${API_IMAGE:-bloodbridge-api:local}
    command: ["node", "dist/worker.js"]
    environment: *api-env
    depends_on:
      redis:
        condition: service_healthy
      migrate:
        condition: service_completed_successfully
    init: true
    restart: unless-stopped

  pgadmin:
    image: dpage/pgadmin4                 # a dev tool: pin a version tag for teams
    profiles: ["tools"]
    environment:
      PGADMIN_DEFAULT_EMAIL: dev@bloodbridge.local
      PGADMIN_DEFAULT_PASSWORD: ${PGADMIN_PASSWORD:-admin}
    ports:
      - "127.0.0.1:5050:80"               # http://localhost:5050
    volumes:
      - pgadmindata:/var/lib/pgadmin
      - ./pgadmin/servers.json:/pgadmin4/servers.json:ro
    depends_on:
      db:
        condition: service_healthy

volumes:
  pgdata: {}
  redisdata: {}
  pgadmindata: {}
```

```json
{
  "Servers": {
    "1": {
      "Name": "BloodBridge (Docker)",
      "Group": "Servers",
      "Host": "db",
      "Port": 5432,
      "MaintenanceDB": "bloodbridge",
      "Username": "bloodbridge",
      "SSLMode": "prefer"
    }
  }
}
```

The JSON above is `pgadmin/servers.json`. pgAdmin reads it on first start, so the BloodBridge server already appears in the sidebar; you type the password once. Note that pgAdmin connects to `db`, the service name, because pgAdmin itself runs inside the Compose network.

### What happens on `docker compose up`

```text
 docker compose up -d --build
        │
        ├─► build image (target runtime) ──► bloodbridge-api:local
        ├─► build image (target build)   ──► for "migrate"
        │
        ├─► start db ──────► healthcheck pg_isready ... healthy
        ├─► start redis ───► healthcheck redis-cli ping ... healthy
        │
        ├─► start migrate ─► prisma migrate deploy ─► exit 0
        │
        ├─► start api ─────► node dist/main.js on :3000 ... healthy
        └─► start worker ──► node dist/worker.js (BullMQ jobs)

 All on network "bloodbridge_default":  db, redis, api, worker
 Published on the host:                 3000 (api)
```

### Running it

```bash
cp .env.example .env                       # then edit the passwords
docker compose up -d --build               # build and start the stack
docker compose ps                          # db, redis, api: healthy; migrate: exited (0)
docker compose logs -f api worker          # watch both processes

curl http://localhost:3000/api/v1/health/live   # {"status":"ok"}

docker compose --profile tools up -d pgadmin    # open http://localhost:5050

# One-off tasks in temporary containers on the same network
docker compose run --rm migrate npx prisma db seed
docker compose exec db psql -U bloodbridge -c "select count(*) from donors;"

docker compose down                        # stop everything, keep the data
```

### `compose.override.yaml` for development

```yaml
# compose.override.yaml: merged automatically on a developer's laptop
services:
  db:
    ports:
      - "127.0.0.1:5432:5432"         # so Prisma Studio on the host can connect
  api:
    build:
      target: dev                     # Nest watch mode (section 33.18)
    environment:
      NODE_ENV: development
    develop:
      watch:
        - action: sync
          path: ./src
          target: /app/src
        - action: rebuild
          path: package-lock.json
  worker:
    profiles: ["worker"]              # in development, start the worker only when needed
```

### `compose.prod.yaml` on a VPS

```yaml
# compose.prod.yaml: used on the server with -f compose.yaml -f compose.prod.yaml
services:
  migrate:
    image: ghcr.io/willaye/bloodbridge-api:build-${TAG:?set TAG}
  api:
    image: ghcr.io/willaye/bloodbridge-api:${TAG:?set TAG}
    ports: !reset []                  # remove the published port; Nginx proxies instead
    deploy:
      resources:
        limits: { memory: 512m, cpus: "1.0" }
  worker:
    image: ghcr.io/willaye/bloodbridge-api:${TAG:?set TAG}
    deploy:
      resources:
        limits: { memory: 384m }
```

```bash
# On the server: pull the exact images CI built and tested, then start
export TAG=sha-3f9c2ab
docker compose -f compose.yaml -f compose.prod.yaml pull
docker compose -f compose.yaml -f compose.prod.yaml up -d --no-build
```

`!reset []` is a Compose merge tag that clears a list from the base file instead of adding to it. CI pushes two images per commit (the `runtime` target and the `build` target used for migrations). On the server, Nginx (Chapter 35) joins the same network and proxies `api.bloodbridge.pk` to `api:3000`.

> **Real-world example:** This is the exact shape used for **BloodBridge**'s staging server: a $10-per-month VPS, one Compose project, nightly `pg_dump` to object storage, and images built by GitHub Actions. The same `compose.yaml` gives every developer an identical local stack, and moving to a PaaS or Kubernetes later reuses the same images unchanged.

> **Key idea:** The image is the unit you build, test and ship; Compose is the plan that wires images, volumes and networks together for one machine. Keep both in Git, keep secrets out of both, and the whole system becomes reproducible.

## Docker cheat sheet

| Goal | Command |
|---|---|
| Run a throwaway container | `docker run --rm -it alpine sh` |
| Run a service in the background | `docker run -d --name bb-redis -p 127.0.0.1:6379:6379 redis:7-alpine` |
| List running / all containers | `docker ps` · `docker ps -a` |
| Follow logs | `docker logs -f --tail 100 <name>` |
| Shell inside a running container | `docker exec -it <name> sh` |
| Stop / remove | `docker stop <name>` · `docker rm -f <name>` |
| Build an image | `docker build -t app:dev .` |
| Build one stage | `docker build --target test .` |
| Build for a server from a Mac | `docker build --platform linux/amd64 -t app:1.0 .` |
| Layers and sizes | `docker history app:dev` |
| Tag and push | `docker tag app:dev ghcr.io/me/app:1.0` · `docker push ghcr.io/me/app:1.0` |
| Volumes | `docker volume ls` · `docker volume inspect <v>` |
| Networks | `docker network ls` · `docker network inspect <n>` |
| Disk usage / clean-up | `docker system df` · `docker system prune` |
| Start a Compose stack | `docker compose up -d --build` |
| Status / logs | `docker compose ps` · `docker compose logs -f api` |
| One-off task | `docker compose run --rm api <command>` |
| Final merged config | `docker compose config` |
| Stop and remove (keep data) | `docker compose down` |
| Hot reload | `docker compose watch` |

## Chapter summary

- Docker solved "it works on my machine" by packaging an app with its runtime, libraries and settings into an **image**. Containers existed in Linux before; Docker (2013) made them easy, and the **OCI** standardised the formats.
- A **container** is an isolated process that shares the host's kernel, using **namespaces** (what it sees) and **cgroups** (what it can use). A **VM** runs its own kernel and is far heavier. Docker Desktop runs a Linux VM on macOS and Windows.
- An image is a stack of read-only **layers**; a container adds a thin writable layer. Images live in **registries** (Docker Hub, GHCR) and are named by **tags** (movable) and **digests** (fixed). Avoid deploying `latest`.
- The CLI talks to `dockerd`, which uses BuildKit, containerd and runc. Access to the Docker socket equals root.
- `docker run` flags: `-d`, `-it`, `--name`, `--rm`, `-p`, `-e`, `--env-file`, `-v`, `--network`, `--restart`, `--memory`, `--init`. Servers in containers must listen on `0.0.0.0`.
- Manage with `ps`, `logs`, `exec`, `inspect`, `stop`, `rm`, `images`, `history` and the `prune` family; `volume prune` deletes data.
- A **Dockerfile** uses `FROM`, `WORKDIR`, `COPY`, `RUN`, `ENV`, `ARG`, `EXPOSE`, `USER`, `HEALTHCHECK` and `CMD`/`ENTRYPOINT`. Use the **exec form** so the app is PID 1 and receives `SIGTERM`.
- Order instructions for the **cache** (dependency manifests first), use `.dockerignore`, and use BuildKit **cache mounts** and **secret mounts**.
- **Multi-stage builds** compile in one stage and ship only the output: `dist/` for NestJS, `.next/standalone` plus `static` and `public` for Next.js, a virtual environment for FastAPI. `NEXT_PUBLIC_` variables are fixed at build time.
- Secure images use small bases (slim, Alpine, distroless), run as **non-root**, pin versions, contain no secrets and are scanned in CI.
- **Volumes** keep data, **bind mounts** share host files, **tmpfs** is memory. Back up databases with dumps, not by copying volume files.
- On a **user-defined network**, containers reach each other **by name**; `localhost` inside a container means that container.
- Configure images at run time with environment variables; keep secrets in secret files or the platform's secret store.
- **Compose** runs a multi-container system from `compose.yaml`: services, `depends_on` with `service_healthy` and `service_completed_successfully`, volumes, networks, `.env` interpolation vs `env_file`, profiles, override files and `watch`.
- Develop with databases in Docker and code on the host, or with a `dev` stage and bind mounts or Compose Watch. Debug with exit codes, logs, `exec`, `run --entrypoint sh` and network tools.
- In CI, test inside the image, tag with commit SHAs, build for the right **platform** and push to a registry. **Kubernetes** orchestrates containers across clusters with pods, deployments and services; adopt it only when you need it.

## Key terms

| Term | Simple meaning |
|---|---|
| Container | An isolated process (or group of processes) running from an image |
| Image | A read-only template with a file system and start-up settings |
| Layer | One stored set of file changes; images are stacks of layers |
| Writable layer | The thin, temporary layer each container adds on top of its image |
| Dockerfile | A text file of instructions that builds an image |
| Build context | The folder sent to Docker when building |
| `.dockerignore` | A list of files to leave out of the build context |
| Registry | A server that stores images (Docker Hub, GHCR) |
| Repository | A named set of versions of one image |
| Tag | A movable human label for an image version |
| Digest | A SHA-256 hash that identifies exact image content |
| Namespace (kernel) | A kernel feature that gives a process its own view of PIDs, network, files |
| cgroup | A kernel feature that limits CPU, memory and other resources |
| Docker daemon (`dockerd`) | The background service that builds and runs containers |
| BuildKit | Docker's modern build engine with caching, secrets and parallel stages |
| OCI | The Open Container Initiative, which standardises images and runtimes |
| Multi-stage build | A Dockerfile with several `FROM` stages, shipping only the last |
| Base image | The image a Dockerfile starts `FROM` |
| Distroless | A minimal image with only a runtime: no shell or package manager |
| Exec form | `CMD ["node", "app.js"]`: runs the program directly as PID 1 |
| PID 1 | The first process in a container, which receives stop signals |
| Volume | Docker-managed storage that outlives containers |
| Bind mount | A host folder or file mapped into a container |
| tmpfs mount | Temporary storage in memory |
| Bridge network | A private virtual network for containers on one host |
| Port publishing | Mapping a host port to a container port (`-p`) |
| Health check | A command Docker runs to test whether a container works |
| Docker Compose | A tool that runs multi-container apps from a YAML file |
| Service (Compose) | One container definition in `compose.yaml`, also its DNS name |
| Profile | A label that makes a Compose service optional |
| Compose Watch | Syncs or rebuilds containers automatically when files change |
| Manifest list | One image tag that holds variants for several CPU architectures |
| Kubernetes | An orchestrator that runs containers across a cluster |
| Pod / Deployment / Service (K8s) | Smallest unit / keeps N pods running / stable name for pods |

## Exercises

1. Run `docker run --rm -it ubuntu:24.04 bash`, install `curl`, exit, and start the same command again. Explain in two sentences why `curl` is gone.
2. Start PostgreSQL 17 in a container with a named volume, create a table with `docker exec ... psql`, remove the container, start a new one with the same volume, and prove the table survived.
3. Run Redis with its port published on `127.0.0.1` only. Use `docker inspect` to find the container's IP address and `docker port` to see the mapping. Explain which of the two addresses your laptop uses.
4. Write a Dockerfile for a small Express "hello" API. Build it, run it with `-p 8080:3000`, and open it in a browser. Then change it to listen on `127.0.0.1` and explain why the browser stops working.
5. Reorder a deliberately badly ordered Dockerfile (`COPY . .` before `npm ci`). Time two builds after a one-line code change, before and after the fix, and record the difference.
6. Create a `.dockerignore` for a NestJS project. Compare the "transferring context" size in the build output with and without it.
7. Convert a single-stage NestJS Dockerfile into the multi-stage version from section 33.10. Compare image sizes with `docker images` and explain where the savings came from using `docker history`.
8. Prove the PID 1 problem: build one image with `CMD npm start` and one with `CMD ["node", "dist/main.js"]`, add a `SIGTERM` handler that logs a message, and time `docker stop` for each.
9. Build a Next.js app with `output: 'standalone'` into an image. First leave out the `.next/static` copy and describe what breaks, then fix it.
10. Write a Dockerfile for a FastAPI app that runs as a non-root user. Show the output of `docker run --rm <image> id`.
11. Create two containers on a user-defined network and show that one reaches the other by name. Then put them on the default bridge and show that the name no longer resolves.
12. Write a `compose.yaml` with PostgreSQL, Redis and your API, using health checks and `condition: service_healthy`. Show `docker compose ps` with all services healthy, and use `docker compose config` to show the interpolated values.
13. Add pgAdmin behind a `tools` profile with a pre-registered server from `servers.json`, and add Compose Watch for hot reload of the API.
14. Write a GitHub Actions workflow that runs tests in the `test` stage, then builds and pushes the `runtime` stage to GHCR tagged with the commit SHA. Pull the image on another machine and run it.

## Interview questions

> **Interview:** What is the difference between a container and a virtual machine?

A virtual machine emulates a complete computer and runs its own operating system kernel on top of a hypervisor, so it is heavy (gigabytes) and boots in tens of seconds, but offers very strong isolation and can run a different OS. A container is an ordinary process isolated by kernel features: namespaces give it its own view of process IDs, network, mounts and host name, and cgroups limit its CPU and memory. All containers share the host's kernel, so they are measured in megabytes and start in under a second. The trade-off is weaker isolation, which is why clouds often run containers inside VMs.

> **Interview:** What is the difference between an image and a container?

An image is an immutable, read-only template made of layers, containing a file system and metadata such as the default command, user and environment. A container is a running or stopped instance of an image, with its own thin writable layer, its own process tree and network. Many containers can run from one image, and deleting a container leaves the image untouched. It is the same relationship as a class and its objects.

> **Interview:** How does Docker layer caching work, and how do you structure a Dockerfile to benefit from it?

Each instruction that changes files creates a layer, and BuildKit reuses a cached layer if the instruction and its inputs (for `COPY`, the file checksums) are unchanged and all previous layers were cached. Once one layer misses the cache, every later layer is rebuilt. So you put rarely changing steps first: the base image, system packages, then copying only `package.json` and the lock file and running `npm ci`, and only after that copying the source and building. Code changes then rebuild only the last few layers. A `.dockerignore` keeps irrelevant files from invalidating `COPY` layers, and cache mounts keep package-manager downloads between builds.

> **Interview:** Explain `CMD` vs `ENTRYPOINT`, and shell form vs exec form.

`CMD` sets the default command, which is replaced by anything written after the image name in `docker run`. `ENTRYPOINT` sets the fixed executable, and `CMD` then supplies its default arguments. The exec form (`["node", "dist/main.js"]`) runs the program directly as PID 1, while the shell form (`node dist/main.js`) runs it under `/bin/sh -c`. Because `docker stop` sends `SIGTERM` to PID 1, the shell form, or wrapping with `npm start`, can prevent the app from receiving the signal, so graceful shutdown never happens and Docker kills it with `SIGKILL` after the timeout. Production images should use the exec form.

> **Interview:** What is a multi-stage build and why use it?

A multi-stage build is a Dockerfile with several `FROM` instructions, each starting a fresh stage. Early stages install all dependencies and compile the code; the final stage starts from a small base image and uses `COPY --from` to take only the build output and production dependencies. The shipped image therefore contains no compilers, dev dependencies, tests or source code, which makes it much smaller, faster to pull and with fewer vulnerabilities. Intermediate stages can also be targeted on purpose, for example `--target test` to run tests in CI.

> **Interview:** What is the difference between a volume and a bind mount?

Both make data available outside a container's temporary writable layer. A named volume is created and managed by Docker, referenced by name, portable across operating systems and the recommended way to store persistent data such as database files. A bind mount maps a specific path on the host into the container, so changes are visible on both sides immediately, which suits mounting source code for hot reload or a single config file. Bind mounts depend on the host's folder structure and permissions, while volumes do not.

> **Interview:** How do containers communicate with each other in Docker Compose?

Compose creates a user-defined bridge network for the project and attaches every service to it. Docker's embedded DNS resolves each service name to the IP addresses of its containers, so the API connects to `db:5432` or `redis:6379` using the container ports, without publishing them. Publishing with `ports` is only needed for traffic from outside Docker. Inside a container, `localhost` refers to that container, so using `localhost` to reach another service is a common bug. Services can be split across several networks to restrict which containers can reach which.

> **Interview:** `depends_on` is set, but the API still fails to connect to the database on start-up. Why, and how do you fix it?

The short form of `depends_on` only waits for the dependency's container to start, not for the database process inside it to accept connections, which can take several seconds. The fix is to give the database a health check, such as `pg_isready`, and use `depends_on` with `condition: service_healthy`, plus `service_completed_successfully` for a migration job that must finish first. The application should also retry connections, because `depends_on` only affects start order, and a database can restart later while the API is running.

> **Interview:** How do you keep secrets out of Docker images?

Never copy `.env` files into the image: list them in `.dockerignore` and avoid blind `COPY . .` without it. Never pass secrets through `ARG` or `ENV`, because build arguments are recorded in the image history and `ENV` values are visible through `docker inspect`. For secrets needed during the build, such as a private registry token, use BuildKit secret mounts, which exist only for one `RUN` step. For run time, inject secrets as environment variables from the platform's secret store or mount them as files under `/run/secrets`, and read them when the app starts. Deleting a file in a later layer does not help, because it still exists in the earlier one.

> **Interview:** When would you choose Kubernetes over Docker Compose?

Compose runs containers on a single host from one simple file, which is ideal for local development and for small production systems on one server. Kubernetes is an orchestrator for clusters: it schedules pods across many nodes, replaces failed ones automatically, performs rolling updates and rollbacks, autoscales, and provides service discovery and ingress. I would choose Kubernetes when the system has many services, needs to run across several machines for scale or availability, and the team can afford the operational complexity, often through a managed service such as EKS or GKE. Otherwise a PaaS, managed container service or Compose on a VPS is simpler and cheaper, and the same images can move to Kubernetes later.
