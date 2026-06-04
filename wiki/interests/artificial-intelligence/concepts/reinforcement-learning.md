---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 2
tags: [intellectual, artificial-intelligence, concept]
---

# Reinforcement Learning

**Field:** Machine Learning, Decision-Making, Agents

## What it is

**Reinforcement Learning (RL)** is a paradigm where an agent learns to make decisions by interacting with an environment. The agent takes actions, receives rewards or penalties, and learns a policy—a mapping from states to actions—that maximizes cumulative reward over time. Unlike supervised learning (which requires labeled data) or unsupervised learning (which finds patterns), RL learns through trial-and-error interaction.

## Key ideas

- **Agent, Environment, State, Action, Reward:** The core components. The agent observes state, takes action, the environment transitions and provides reward, and the cycle repeats.
- **Policy:** The learned mapping from state to action (or action probabilities). The goal of RL is to find an optimal policy that maximizes expected return.
- **Value Functions:** Estimate the expected cumulative reward from a state (or state-action pair). Value-based methods (Q-learning) learn value functions and derive policies from them.
- **Q-Learning:** A model-free algorithm that learns the Q-function (expected return for taking action A in state S). The agent builds a table or neural network approximating Q(s,a). Works well for discrete state/action spaces.
- **Policy Gradient Methods:** Directly optimize the policy rather than learning value functions. Parametrize the policy as a neural network and use gradient ascent. Better for continuous action spaces.
- **Deep Q-Networks (DQN):** Combines Q-learning with deep neural networks to handle high-dimensional state spaces (like images in Atari games). Introduced experience replay and target networks for stability.
- **Exploration vs. Exploitation:** A core dilemma. Exploitation (follow the best known action) vs. exploration (try new actions to discover better ones). Addressed via epsilon-greedy, softmax exploration, and other strategies.

## Why it matters

- **Game-Playing:** AlphaGo (combination of RL and tree search) defeated world champion Lee Sedol at Go—a game with more possible positions than atoms in the universe
- **Robotics:** RL trains robots to grasp objects, walk, and perform complex manipulation tasks
- **Autonomous Systems:** Self-driving cars and drones use RL to make real-time decisions
- **Optimization:** RL solves scheduling, routing, and resource allocation problems
- **Human Feedback Integration:** Used in LLM post-training (RLHF); learns from human preferences rather than explicit labels

## Key people involved

- **Richard Sutton:** Pioneer of temporal difference learning and RL theory; "father of modern RL"
- **David Silver:** DeepMind researcher; led AlphaGo project; expert in RL and game-playing
- **Pieter Abbeel:** UC Berkeley professor; leader in robotics and continuous control via RL
- **Stuart Russell:** Co-author of "Artificial Intelligence: A Modern Approach"; works on AI safety and alignment
- **Andrej Karpathy:** Explains RL concepts accessibly through education and public writing

## How it connects to other concepts

- **Deep Learning:** Modern RL uses deep neural networks as function approximators (DQN, policy networks)
- **Transformers:** Increasingly used as backbone for RL agents, especially in language-based tasks
- **LLMs and RLHF:** Reinforcement Learning from Human Feedback fine-tunes LLMs using reward signals from human preferences
- **Agentic AI:** RL is the training paradigm for autonomous agents that plan and execute multi-step tasks
- **Game Theory:** Multi-agent RL involves multiple agents with competing or aligned objectives
- **Optimization:** RL can be viewed as solving optimization problems in high-dimensional spaces

## Further reading

1. **"Reinforcement Learning: An Introduction"** (Sutton & Barto, 2018) — Standard textbook; comprehensive and accessible
2. **"Policy Gradient Algorithms"** by Lilian Weng (lilianweng.github.io) — Technical blog post on policy gradient methods
3. **"Deep Reinforcement Learning Hands-On"** (Lapan, 2020) — Practical guide with code examples

## Sources

- [Medium: Deep Reinforcement Learning - Deep Q-learning and Policy Gradients](https://medium.com/deep-math-machine-learning-ai/ch-13-deep-reinforcement-learning-deep-q-learning-and-policy-gradients-towards-agi-a2a0b611617e)
- [Study.com: Q-learning, Policy Gradients and Deep Reinforcement Techniques](https://study.com/academy/lesson/q-learning-policy-gradients-and-deep-reinforcement-techniques.html)
