import { Node, Engine } from 'godot';
import { AbstractSceneManager } from '../../Manager/AbstractSceneManager';

export default class GodotSceneManager extends AbstractSceneManager {
    private currentScene: string = "";

    LoadScene(sceneName: string, onLaunched?: () => void): void {
        if (this.currentScene === sceneName) {
            console.warn(`Scene ${sceneName} is already loaded`);
            return;
        }

        const sceneTree = Engine.get_main_loop() as any;
        if (sceneTree && sceneTree.changeSceneToFile) {
            sceneTree.changeSceneToFile(sceneName);
            this.currentScene = sceneName;
            if (onLaunched) {
                onLaunched();
            }
        }
    }

    GetCurrentScene(): string {
        return this.currentScene;
    }

    PreloadScene(sceneName: string, onProgress?: (finish: number, total: number, item: any) => void, onComplete?: (error: Error | null) => void): void {
        const resourceLoader = Engine.get_main_loop() as any;
        if (resourceLoader && resourceLoader.load) {
            resourceLoader.load(sceneName, onProgress, onComplete);
        }
    }

    AddToScene(node: Node): void {
        const sceneTree = Engine.get_main_loop() as any;
        if (sceneTree && sceneTree.root) {
            sceneTree.root.add_child(node);
        }
    }

    RemoveFromScene(node: Node): void {
        const parent = node.get_parent();
        if (parent) {
            parent.remove_child(node);
        }
    }
}
