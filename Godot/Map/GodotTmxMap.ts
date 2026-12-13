import { Node, TileMap, TileMapLayer, Vector2I, Vector2 } from 'godot';

export default class GodotTmxMap {
    private tileMap: TileMap | null = null;

    constructor(tileMap?: TileMap | null) {
        if (tileMap) this.Attach(tileMap);
    }

    private Attach(tileMap: TileMap) {
        this.tileMap = tileMap;
    }

    GetNode(): Node | null {
        return this.tileMap ?? null;
    }

    GetLayer(name: string): TileMapLayer | null {
        if (!this.tileMap) return null;
        const layers = this.tileMap.getChildren();
        for (const child of layers) {
            if ((child as any).name === name && child instanceof TileMapLayer) {
                return child as TileMapLayer;
            }
        }
        return null;
    }

    GetTileGID(layerName: string, x: number, y: number): number {
        const layer = this.GetLayer(layerName);
        if (!layer) return 0;
        const cell = layer.getCellSourceId(new Vector2I(x, y));
        if (cell < 0) return 0;
        return cell;
    }

    SetTileGID(layerName: string, x: number, y: number, gid: number): boolean {
        const layer = this.GetLayer(layerName);
        if (!layer) return false;
        layer.setCell(new Vector2I(x, y), gid);
        return true;
    }

    GetPropertiesForGID(gid: number): any | null {
        if (!this.tileMap) return null;
        const tileSet = this.tileMap.tileSet;
        if (!tileSet) return null;
        return null;
    }

    GetObjectGroup(_name: string): any[] | null {
        if (!this.tileMap) return null;
        return null;
    }

    WorldToTile(worldPos: Vector2): Vector2 | null {
        if (!this.tileMap) return null;
        const localPos = this.tileMap.toLocal(worldPos);
        const mapPos = this.tileMap.localToMap(localPos);
        return new Vector2(mapPos.x, mapPos.y);
    }

    TileToWorld(tx: number, ty: number): Vector2 | null {
        if (!this.tileMap) return null;
        const mapPos = this.tileMap.mapToLocal(new Vector2I(tx, ty));
        return new Vector2(mapPos.x, mapPos.y);
    }

    Destroy() {
        this.tileMap = null;
    }
}


