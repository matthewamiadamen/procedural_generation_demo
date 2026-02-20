export class UI {
  private root: HTMLDivElement;
  private seedInput: HTMLInputElement;
  private seedButton: HTMLButtonElement;

  constructor(initialSeed: string, onSeedSubmit: (seed: string) => void) {
    this.root = document.createElement("div");
    this.root.style.position = "fixed";
    this.root.style.top = "12px";
    this.root.style.left = "12px";
    this.root.style.zIndex = "9999";
    this.root.style.background = "rgba(0,0,0,0.7)";
    this.root.style.color = "white";
    this.root.style.padding = "12px";
    this.root.style.fontFamily = "Arial, sans-serif";
    this.root.style.fontSize = "14px";
    this.root.style.maxWidth = "460px";

    const lines = [
      "Welcome to 3D World Infinite Explore",
      "To move use WASD",
      "Press Space to jump",
      "To talk to an NPC press T",
      "NPCs will come to you if you press T and are in a city",
      "Terrain is infinite",
      "You can swim in water",
    ];

    for (const line of lines) {
      const p = document.createElement("div");
      p.textContent = line;
      p.style.marginBottom = "4px";
      this.root.appendChild(p);
    }

    const controlsTitle = document.createElement("div");
    controlsTitle.textContent = "Controls:";
    controlsTitle.style.marginTop = "8px";
    controlsTitle.style.marginBottom = "4px";
    this.root.appendChild(controlsTitle);

    this.root.appendChild(this.createKeyboardGraphic());

    const seedRow = document.createElement("div");
    seedRow.style.display = "flex";
    seedRow.style.gap = "8px";
    seedRow.style.marginTop = "10px";

    this.seedInput = document.createElement("input");
    this.seedInput.type = "text";
    this.seedInput.value = initialSeed;
    this.seedInput.placeholder = "Enter seed";
    this.seedInput.style.flex = "1";

    this.seedButton = document.createElement("button");
    this.seedButton.textContent = "Enter";

    const submit = () => {
      const nextSeed = this.seedInput.value.trim();
      if (!nextSeed) return;
      onSeedSubmit(nextSeed);
    };

    this.seedButton.addEventListener("click", submit);
    this.seedInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
    });

    seedRow.appendChild(this.seedInput);
    seedRow.appendChild(this.seedButton);
    this.root.appendChild(seedRow);

    document.body.appendChild(this.root);
  }

  private createKeyboardGraphic() {
    const wrap = document.createElement("div");
    wrap.style.display = "inline-flex";
    wrap.style.flexDirection = "column";
    wrap.style.gap = "4px";
    wrap.style.marginBottom = "4px";

    const top = document.createElement("div");
    top.style.display = "flex";
    top.style.justifyContent = "center";

    const bottom = document.createElement("div");
    bottom.style.display = "flex";
    bottom.style.gap = "4px";
    bottom.style.justifyContent = "center";

    top.appendChild(this.keyBox("W"));
    bottom.appendChild(this.keyBox("A"));
    bottom.appendChild(this.keyBox("S"));
    bottom.appendChild(this.keyBox("D"));

    const space = this.keyBox("SPACE");
    space.style.width = "130px";

    wrap.appendChild(top);
    wrap.appendChild(bottom);
    wrap.appendChild(space);

    return wrap;
  }

  private keyBox(label: string) {
    const key = document.createElement("div");
    key.textContent = label;
    key.style.width = "30px";
    key.style.height = "30px";
    key.style.display = "flex";
    key.style.alignItems = "center";
    key.style.justifyContent = "center";
    key.style.border = "1px solid white";
    key.style.background = "rgba(255,255,255,0.15)";
    key.style.fontSize = "12px";
    key.style.marginTop = "4px";
    return key;
  }
}
