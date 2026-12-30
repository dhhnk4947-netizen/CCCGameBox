import { _decorator, Component, Node, UITransform, Widget } from 'cc';
import type { BugBlasterGlobalContext } from './BugBlasterGlobalContext';

const { ccclass } = _decorator;

// 托盘上沿距屏底 390，另留出一排移出牌和上下间距。
const TRAY_TOP = 390;
const BOTTOM = 148;
const TOP = 40;
const SIDE = 32;
const MIN_SCALE = 0.8;
// 750 设计宽度下，竖屏固定宽度适配的最短高度为 750 × 1.5。
const SHORTEST_HEIGHT = 1125;
// 顶部 218 + 七行牌 584 + 移出区 100 + 托盘 390 + 间距 28。
const COMPACT_HEIGHT = 1320;

@ccclass('BugBlasterLevelLayout')
export class BugBlasterLevelLayout extends Component {
    private config: BugBlasterGlobalContext.LevelConfig = null;
    private container: UITransform = null;
    private controls: { widget: Widget, top: number, bottom: number }[] = [];

    init(level: number, config: BugBlasterGlobalContext.LevelConfig): void {
        if (!config || config.iconIds.length * 3 !== this.node.children.length) {
            throw new Error(`BugBlaster 第${level}关配置与牌数不匹配`);
        }
        this.config = config;
    }

    protected onEnable(): void {
        this.container = this.node.parent?.getComponent(UITransform);
        if (!this.container) return;
        this.container.node.on(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.container.node.parent?.on(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.fit();
    }

    protected onDisable(): void {
        this.container?.node.off(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.container?.node.parent?.off(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.fitControls(1, 0);
        this.container = null;
    }

    private fitControls(scale: number, inset: number): void {
        // 只在进入短屏布局时记录原始边距，退出或换关时还原。
        if (scale < 1 && !this.controls.length) {
            const base = this.container.node.parent;
            for (const name of ['backBtn', 'levelTitle', 'meter', 'tray', 'btns']) {
                const widget = base.getChildByName(name)?.getComponent(Widget);
                if (widget) this.controls.push({ widget, top: widget.top, bottom: widget.bottom });
            }
        }
        for (const { widget, top, bottom } of this.controls) {
            widget.node.setScale(scale, scale, 1);
            if (widget.isAlignTop) widget.top = scale === 1 ? top : Math.max(4, top * scale - inset);
            if (widget.isAlignBottom) widget.bottom = bottom * scale;
            widget.updateAlignment();
        }
        if (scale === 1) this.controls.length = 0;
    }

    private fit(): void {
        if (!this.container || !this.config) return;
        const board = this.getComponent(UITransform);
        const base = this.container.node.parent.getComponent(UITransform);
        // 短屏优先收紧上下操作区，给七行牌和移出区留出空间。
        const compact = Math.min(1, Math.max(0, (COMPACT_HEIGHT - base.height) / (COMPACT_HEIGHT - SHORTEST_HEIGHT)));
        const uiScale = 1 - compact * (1 - MIN_SCALE);
        const inset = 28 * compact;
        this.fitControls(uiScale, inset);
        const top = this.container.getComponent(Widget).top;
        const header = top * uiScale - inset;
        const areaHeight = Math.min(this.container.height, base.height - header - TRAY_TOP * uiScale);
        const width = Math.min(this.container.width, base.width) - SIDE * 2;
        const height = areaHeight - (TOP + BOTTOM) * uiScale;
        if (width <= 0 || height <= 0 || !board.width || !board.height) return;

        // 只对关卡根节点设置绝对缩放，避免重复叠乘。
        const limit = Math.min(width / board.width, height / board.height);
        const scale = Math.max(MIN_SCALE, Math.min(this.config.scale, Math.floor(limit * 100) / 100));
        this.node.setScale(scale, scale, 1);
        // levelBase 保持顶对齐，补偿操作区收紧后空出的高度。
        const y = (this.container.height - areaHeight + (BOTTOM - TOP) * uiScale) / 2;
        this.node.setPosition(0, y + top - header, 0);
    }
}
