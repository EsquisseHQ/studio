<p align="center"><img src="./esquisse-logo.png" alt="Esquisse" width="112"></p>

# Esquisse

**[Join the Esquisse Discord](https://discord.gg/qd6CPEhAQ)** · [Try the demo](https://esquisse.top/image) · [Get involved](#get-involved)

We’re building Esquisse with the creators and developers who use it. You can try the demo, share what’s missing from your workflow, and help decide which tools we build next.

Esquisse is an open-source web studio for generative media, starting with images. Before you generate, you should be able to see what the model provider charges, what Esquisse keeps, and how much you’ll pay.

Read our commitments on pricing, billing, cancellation and fair compensation in the [business principles](BUSINESS_PRINCIPLES.md).

![Image Studio with its prompt composer, reference and element pickers, model settings and upfront quote](.github/image-studio-demo.png)

## Project status

The hosted demo is free and runs in guest mode. Download any images you want to keep, as demo files expire when the service restarts. Open **Image** to start a prompt. Use **+** to import a reference or **@** to reuse a character, location or prop. Choose a model to see its aspect ratios and pixel dimensions. In Esquisse Demo, **Auto** follows the first reference or uses a square canvas when you start from text.

The simulator can render one to four variations with adjustable detail, resolution and background. **2K** and **4K** resize the demo photograph or reference to 2048 or 3840 pixels on its longest edge. **Transparent** exports the sample bottle as a cutout or frames your imported artwork on a clear canvas, preserving any existing transparency. Choose PNG or WebP for transparent output. The **Generate** button shows the provider price or **Free demo**. Download individual files and receipts from **My renders**. A local installation also supports FLUX with your own provider key. See the [developer setup](CONTRIBUTING.md#developer-setup).

In a local installation, choose **Sign in → Create an account** before generating. **My renders** retrieves your images and receipts when you sign back in from another browser. Email and password work out of the box. Google sign-in requires a configured OAuth client. [Account setup](CONTRIBUTING.md#accounts-and-saved-images)

This repository hosts the web app and website. Follow the [web roadmap](https://github.com/EsquisseHQ/studio/issues/14) for work in this repository or visit the [Esquisse project board](https://github.com/orgs/EsquisseHQ/projects/1) for the product overview.

## V0.1 design decisions

The current prototype runs on SQLite. The approved design for the shared alpha calls for a separate generation worker, PostgreSQL and private object storage.

- [Product](docs/v0.1/product.md) and [architecture](docs/v0.1/architecture.md)
- [Engineering stack](docs/v0.1/stack.md) and [infrastructure](docs/v0.1/infrastructure.md)
- [Quality and delivery](docs/v0.1/quality-and-delivery.md) and [security and operations](docs/v0.1/security-and-operations.md)

## Get involved

**What’s missing from your creative workflow?** Tell us about the last time you ran into that problem. A concrete example gives other people something to build on.

- [Share an idea](https://github.com/EsquisseHQ/studio/discussions) — Suggest a tool, describe a frustration, or weigh in on someone else’s proposal.
- [Find a task](https://github.com/EsquisseHQ/studio/issues) — Pick up an issue, test a change, or help reproduce a bug.
- [Join the Esquisse Discord](https://discord.gg/qd6CPEhAQ) — Share your work in **#creations**, suggest improvements in **#ideas-and-feedback**, or find other contributors in **#contribute**.

Developers can start with the [setup instructions](CONTRIBUTING.md#developer-setup). Coding agents can follow [AGENTS.md](AGENTS.md). For more on how the community shapes Esquisse, visit the [wiki](https://github.com/EsquisseHQ/studio/wiki).

## License

Esquisse's code is released under the [MIT License](LICENSE). Integrated models and provider APIs have their own terms.
