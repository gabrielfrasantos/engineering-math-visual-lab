import { BoxCorners, labelGap, MarkCounterexample, origin, type Scene, StartScene, type View } from "../lesson/Scene";
import { Add } from "../shapes/Arrows";
import { FromColumns, ImagesOf, Multiply } from "../shapes/Matrix";
import { AddArrow } from "../shapes/Scene";
import { ArePerpendicular, BallAxes, type State, Turned } from "./Frame";

export const startView: View = { azimuth: 0.5, elevation: 0.9, distance: 5.8, target: { x: 0, y: 0, z: 0.1 } };

export const arrowNames = ["u", "v", "w"] as const;

// Below the corner, where no image has its name. Far enough for a phone, where the word is large beside the scene.
const wordGap = -9 * labelGap;

export interface Shown
{
    images: boolean;
    counterexample: boolean;
}

export function BuildScene(state: State, { images: showsImages, counterexample }: Shown): Scene
{
    const scene = StartScene();
    const arrows = Turned(state);
    arrows.forEach((arrow, i) => AddArrow(scene, arrow, 0.02, "input", arrowNames[i]!));
    if (!showsImages)
        return scene;

    const images = ImagesOf(state.matrix, arrows);
    scene.spheres.push({ centre: origin, radius: 1, look: "ball", axes: BallAxes(state.matrix, arrows) });
    images.forEach((image, i) => AddArrow(scene, image, 0.03, "output", `A ${arrowNames[i]}`));
    // The images are the edges of a box. Its sides are square to each other only when the images are perpendicular.
    const edges = FromColumns(images);
    scene.blocks.push({ corners: BoxCorners({ x: 0.5, y: 0.5, z: 0.5 }, 0.5).map((corner) => Multiply(edges, corner)), look: "output", filled: false });
    if (counterexample && !ArePerpendicular(images[0], images[1]))
        MarkCounterexample(scene, Add(images[0], images[1]), wordGap);
    return scene;
}
