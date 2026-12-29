{% set site = json("data/site.json") %}{% set home = json("data/home.json") %}{% macro shots(ids) %}{% for id in ids %}- **{{ home.shots[id].title }}.** {{ home.shots[id].note }}
{% endfor %}{% endmacro %}# {{ site.name }}

One fast, native app for all your AI models and coding agents, on every machine you work on. Free and open source, for macOS and Linux. No browser engine inside, no account with us, no telemetry.

- Downloads: {{ site.repo }}/releases
- Source: {{ site.repo }}
- Licence: MIT
- Made by [{{ site.creator.name }}]({{ site.creator.url }})

## In short

{% for n in home.numbers %}- **{{ n.value }}** {{ n.label }}
{% endfor %}

## Your models

Bring your own keys, and talk to any model from one place. Run many threads at once, and attach files and pictures.

{{ shots(["providers", "models", "queue"]) }}
## Your projects

Models read, edit and run things in your folders. You choose what they may do without asking.

{{ shots(["changes", "files", "question", "rules"]) }}
## Your coding agents

Run Claude Code, Codex and OpenCode side by side, with the logins you already have. Others work too, if they speak the [Agent Client Protocol](https://agentclientprotocol.com).

{{ shots(["agent", "kinds", "updates"]) }}
## Your machines

Work on servers over SSH and in Docker or Podman containers, also on those servers. All threads are in one list. Once the user says yes, the app puts its server there. It downloads just the one that fits, {{ home.app.server.from }} to {{ home.app.server.to }} MB, and checks it. The other machine needs no internet for that.

{{ shots(["machines", "machine", "containers"]) }}
## Your tools, your way

{{ shots(["mcp", "prompts", "palette", "shortcuts", "chat-light", "appearance-light", "reports"]) }}
## Size

The Mac app is {{ home.app.total }} MB, its server included, and {{ home.app.download }} MB to download:

| Part | Size | |
|---|---|---|
{% for b in home.bundle %}| {{ b.name }} | {{ b.mb }} | {{ b.note }} |
{% endfor %}

Installed size on a Mac with Apple silicon, 28 December 2026. Desktop apps are their makers' downloads, unpacked and added up. Command lines are the unpacked sizes of their official packages. They aren't equals: Claude and Codex desktop are whole chat apps too, and BloodyHarness uses the agents you have installed, which add their own size.

| App | Version | Size | |
|---|---|---|---|
{% for g in home.sizes %}{% for a in g.apps %}| {{ a.name }} | {{ a.version }} | {{ a.mb }} | {{ a.built }} |
{% endfor %}{% endfor %}

## Speed

Our own measurements of the Mac app on {{ home.app.measured.on }}, on an {{ home.app.measured.mac }}, with 1,000 made-up threads. Each is the middle one of several, or the smallest and the largest. Memory is what Activity Monitor shows. The very first start after installing takes longer, because macOS checks new programs. We didn't time the other apps or measure their memory.

{% for m in home.measured %}- {{ m.what }}: {{ m.value }}
{% endfor %}

Why:

{% for s in home.savings %}- **{{ s.what }}.** {{ s.how }}
{% endfor %}

## Status

Early release. Chat, coding agents, remote machines, containers, files and terminals are used and tested by hand on macOS and Arch Linux. It is young, so expect some bugs, and please report them: {{ site.repo }}/issues

{% for s in home.systems %}- **{{ s.name }}:** {{ s.state }}
{% endfor %}{% for s in home.notes %}- **{{ s.what }}:** {{ s.how }}
{% endfor %}

## Install

On macOS and Linux:

    {{ site.install }}

More, also for agents: {{ origin }}/llms.txt
