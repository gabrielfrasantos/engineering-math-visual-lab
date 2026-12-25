import * as Three from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { type Block, blockSides, type Label, labelGap, type Link, type Look, type Scene, type Sphere, type Vector3, type View } from "../lesson/Scene";
import { Make } from "./Elements";
import { PaletteFor } from "./Palette";

const fieldOfView = 60;
const smallSphere = 0.1;
const keyTurn = 0.12;
const keyMove = 0.15;
const keyZoom = 0.9;
const steepest = 1.5;
const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;

function ToThree(point: Vector3): Three.Vector3
{
    return new Three.Vector3(point.x, point.y, point.z);
}

// Draws the scene of a lesson. Draws only when something changes, to save the battery.
export class Stage
{
    private readonly renderer: Three.WebGLRenderer;
    private readonly camera = new Three.PerspectiveCamera(fieldOfView, 1, 0.1, 100);
    private readonly controls: OrbitControls;
    private readonly world = new Three.Scene();
    private readonly parts = new Three.Group();
    // Shared by all scenes, so that a change of the numbers builds as little as possible.
    private readonly ball = new Three.SphereGeometry(1, 64, 40);
    private readonly dot = new Three.SphereGeometry(1, 16, 10);
    private readonly tube = new Three.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0);
    private readonly cone = new Three.ConeGeometry(1, 1, 20).translate(0, 0.5, 0);
    private readonly dark = matchMedia("(prefers-color-scheme: dark)");
    private scene: Scene | undefined;
    private view: View | undefined;
    // Kept between scenes: a new material makes the browser build its shader again.
    private readonly surfaces = new Map<Look, Three.MeshStandardMaterial>();
    private readonly outlines = new Map<string, LineMaterial>();
    private labels: { at: Three.Vector3; element: HTMLElement }[] = [];
    private frame = 0;

    // Throws when the browser cannot draw 3D.
    constructor(private readonly canvas: HTMLCanvasElement, private readonly labelLayer: HTMLElement, turned: () => void)
    {
        this.renderer = new Three.WebGLRenderer({ canvas, antialias: true, alpha: true });
        this.camera.up.set(0, 0, 1);
        this.controls = new OrbitControls(this.camera, canvas);
        this.controls.minDistance = 2;
        this.controls.maxDistance = 20;
        this.controls.addEventListener("change", () => this.Request());
        this.controls.addEventListener("start", turned);

        const key = new Three.DirectionalLight(0xffffff, 2.6);
        key.position.set(2.5, 5, 7);
        this.world.add(this.parts, key, new Three.HemisphereLight(0xffffff, 0xb8c0cc, 1.2));

        new ResizeObserver(() => this.Resize()).observe(canvas);
        this.dark.addEventListener("change", () => this.ChangeColours());
        canvas.addEventListener("keydown", (event) => this.PressKey(event));
        canvas.addEventListener("webglcontextrestored", () => this.Rebuild());
        this.Resize();
    }

    Show(scene: Scene): void
    {
        this.scene = scene;
        this.Rebuild();
    }

    UseView(view: View): void
    {
        this.view = view;
        this.ResetView();
    }

    ResetView(): void
    {
        if (this.view === undefined)
            return;

        this.controls.target.copy(ToThree(this.view.target));
        this.PlaceCamera(this.view.azimuth, this.view.elevation, this.view.distance);
    }

    private PlaceCamera(azimuth: number, elevation: number, distance: number): void
    {
        const flat = distance * Math.cos(elevation);
        this.camera.position.set(flat * Math.cos(azimuth), flat * Math.sin(azimuth), distance * Math.sin(elevation)).add(this.controls.target);
        this.controls.update();
        this.Request();
    }

    // Arrows turn, arrows with Shift move, + and − zoom.
    private PressKey(event: KeyboardEvent): void
    {
        const right = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
        const up = Number(event.key === "ArrowUp") - Number(event.key === "ArrowDown");
        const closer = Number(event.key === "+" || event.key === "=") - Number(event.key === "-");
        if ((right === 0 && up === 0 && closer === 0) || event.ctrlKey || event.metaKey || event.altKey)
            return;

        event.preventDefault();
        if (event.shiftKey && closer === 0)
            this.MoveCamera(right * keyMove, up * keyMove);
        else
            this.TurnCamera(-right * keyTurn, -up * keyTurn, keyZoom ** closer);
    }

    private MoveCamera(right: number, up: number): void
    {
        const move = new Three.Vector3().setFromMatrixColumn(this.camera.matrix, 0).multiplyScalar(-right);
        move.addScaledVector(new Three.Vector3().setFromMatrixColumn(this.camera.matrix, 1), -up);
        this.camera.position.add(move);
        this.controls.target.add(move);
        this.controls.update();
        this.Request();
    }

    private TurnCamera(azimuth: number, elevation: number, zoom: number): void
    {
        const { x, y, z } = this.camera.position.clone().sub(this.controls.target);
        const distance = Math.hypot(x, y, z);
        const newElevation = Three.MathUtils.clamp(Math.asin(z / distance) + elevation, -steepest, steepest);
        this.PlaceCamera(Math.atan2(y, x) + azimuth, newElevation, distance * zoom);
    }

    private Resize(): void
    {
        const { clientWidth, clientHeight } = this.canvas;
        if (clientWidth === 0 || clientHeight === 0)
            return;

        this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        this.renderer.setSize(clientWidth, clientHeight, false);
        this.camera.aspect = clientWidth / clientHeight;
        // A tall canvas keeps the width of the scene, not its height.
        const half = Math.tan(Three.MathUtils.degToRad(fieldOfView / 2)) / Math.min(1, this.camera.aspect);
        this.camera.fov = Three.MathUtils.radToDeg(2 * Math.atan(half));
        this.camera.updateProjectionMatrix();
        this.Request();
    }

    // Many changes between two frames give one drawing.
    private Request(): void
    {
        this.frame ||= requestAnimationFrame(() =>
        {
            this.frame = 0;
            this.renderer.render(this.world, this.camera);
            this.PlaceLabels();
        });
    }

    private Rebuild(): void
    {
        if (this.scene === undefined)
            return;

        this.Clear();
        const [stretched, round] = [this.scene.spheres.filter(({ axes }) => axes), this.scene.spheres.filter(({ axes }) => !axes)];
        this.AddSpheres(round);
        stretched.forEach((sphere) => this.AddStretched(sphere));
        this.scene.links.forEach((link) => this.AddTube(link));
        this.scene.arrows.forEach((arrow) => this.AddArrow(arrow));
        this.scene.blocks.forEach((block) => this.AddBlock(block));
        this.labels = this.scene.labels.map((label) => this.MakeLabel(label));
        this.PlaceLabels();
        this.labelLayer.replaceChildren(...this.labels.map((label) => label.element));
        this.Request();
    }

    private Clear(): void
    {
        const shared: Three.BufferGeometry[] = [this.ball, this.dot, this.tube, this.cone];
        for (const part of this.parts.children as Three.Mesh[])
        {
            if (!shared.includes(part.geometry))
                part.geometry.dispose();
            if (part instanceof Three.InstancedMesh)
                part.dispose();
        }
        this.parts.clear();
    }

    private ChangeColours(): void
    {
        for (const material of [...this.surfaces.values(), ...this.outlines.values()])
            material.dispose();
        this.surfaces.clear();
        this.outlines.clear();
        this.Rebuild();
    }

    private Surface(look: Look): Three.MeshStandardMaterial
    {
        const surface = this.surfaces.get(look) ?? this.MakeSurface(look);
        this.surfaces.set(look, surface);
        return surface;
    }

    private Outline(look: Look, linewidth: number): LineMaterial
    {
        const key = `${look} ${linewidth}`;
        const outline = this.outlines.get(key) ?? new LineMaterial({ color: PaletteFor(this.dark.matches)[look].color, linewidth });
        this.outlines.set(key, outline);
        return outline;
    }

    private MakeSurface(look: Look): Three.MeshStandardMaterial
    {
        const { color, opacity } = PaletteFor(this.dark.matches)[look];
        const transparent = opacity < 1;
        // Two passes draw the far side of a transparent solid before its near side.
        return new Three.MeshStandardMaterial({ color, opacity, transparent, depthWrite: !transparent, side: transparent ? Three.DoubleSide : Three.FrontSide, forceSinglePass: false, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: 1 });
    }

    // One mesh for all spheres of one look and one detail: a scene can hold 200 points.
    private AddSpheres(spheres: readonly Sphere[]): void
    {
        const groups = Map.groupBy(spheres, (sphere) => `${sphere.look} ${sphere.radius < smallSphere}`);
        const place = new Three.Matrix4();
        for (const group of groups.values())
        {
            const first = group[0]!;
            const mesh = new Three.InstancedMesh(first.radius < smallSphere ? this.dot : this.ball, this.Surface(first.look), group.length);
            group.forEach(({ centre, radius }, i) => mesh.setMatrixAt(i, place.makeScale(radius, radius, radius).setPosition(centre.x, centre.y, centre.z)));
            this.parts.add(mesh);
        }
    }

    // Its own mesh: the light on shared meshes is right only while the axes stay perpendicular.
    private AddStretched({ centre, radius, look, axes }: Sphere): void
    {
        const [x, y, z] = axes!.map((axis) => ToThree(axis).multiplyScalar(radius)) as [Three.Vector3, Three.Vector3, Three.Vector3];
        const mesh = new Three.Mesh(this.ball, this.Surface(look));
        mesh.matrixAutoUpdate = false;
        mesh.matrix.makeBasis(x, y, z).setPosition(ToThree(centre));
        this.parts.add(mesh);
    }

    private AddTube({ from, to, radius, look }: Link, geometry: Three.BufferGeometry = this.tube): void
    {
        const start = ToThree(from);
        const along = ToThree(to).sub(start);
        const length = along.length();
        if (length === 0)
            return;

        const mesh = new Three.Mesh(geometry, this.Surface(look));
        mesh.position.copy(start);
        mesh.scale.set(radius, length, radius);
        mesh.quaternion.setFromUnitVectors(new Three.Vector3(0, 1, 0), along.divideScalar(length));
        this.parts.add(mesh);
    }

    private AddArrow(arrow: Link): void
    {
        this.AddTube(arrow);
        const from = ToThree(arrow.from);
        const to = ToThree(arrow.to);
        const tip = to.clone().add(to.clone().sub(from).setLength(labelGap));
        this.AddTube({ from: arrow.to, to: tip, radius: 0.04, look: arrow.look }, this.cone);
    }

    private AddBlock(block: Block): void
    {
        const corner = (index: number) => ToThree(block.corners[index]!);
        if (block.filled)
        {
            const triangles = blockSides.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].map(corner));
            const geometry = new Three.BufferGeometry().setFromPoints(triangles);
            geometry.computeVertexNormals();
            this.parts.add(new Three.Mesh(geometry, this.Surface(block.look)));
        }

        const outline = new LineSegmentsGeometry().setPositions(edges.flatMap((edge) => edge.flatMap((index) => corner(index).toArray())));
        this.parts.add(new LineSegments2(outline, this.Outline(block.look, block.filled ? 2.5 : 1.75)));
    }

    private MakeLabel({ text, at, beside }: Label)
    {
        const element = Make("span", { textContent: text, className: text === "Counterexample" ? "counterexample" : "" });
        element.classList.toggle("beside", beside === true);
        return { at: ToThree(at), element };
    }

    private PlaceLabels(): void
    {
        const { clientWidth, clientHeight } = this.canvas;
        this.camera.updateMatrixWorld();
        for (const { at, element } of this.labels)
        {
            const place = at.clone().project(this.camera);
            const x = ((place.x + 1) / 2) * clientWidth;
            const y = ((1 - place.y) / 2) * clientHeight;
            element.hidden = place.z > 1;
            element.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
        }
    }
}
