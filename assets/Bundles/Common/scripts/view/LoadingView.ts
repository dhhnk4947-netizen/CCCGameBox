import { _decorator, clamp01, Color, easing, Graphics, Mask, Node, UITransform, view } from 'cc';
import { Path } from '../../Tea/decorators/tea.decorators';
import { TBundleName, Cutscene } from '../../Tea/UI/UIView';
const { ccclass } = _decorator;

const REVEAL_DELAY = 0.5;
const FOAM_RADIUS = 300;

@ccclass('LoadingView')
@TBundleName("Common")
export class LoadingView extends Cutscene {
    @Path('Mask', UITransform)
    animNode: UITransform = null;
    @Path('Mask', Mask)
    animMask: Mask = null;
    @Path('Mask/loading', UITransform)
    private water: UITransform = null;

    private foam: Node;
    private diameter = 0;
    private progress = 1;
    private delay = 0;
    private revealing = false;

    protected onLoad(): void {
        this.animMask.segments = 80;
        this.foam = new Node('Foam');
        this.foam.layer = this.node.layer;
        this.node.addChild(this.foam);
        this.drawFoam(this.foam.addComponent(Graphics));
    }

    protected onEnable(): void {
        this.progress = 1;
        this.resize();
        view.on('design-resolution-changed', this.resize, this);
    }

    protected onDisable(): void {
        view.off('design-resolution-changed', this.resize, this);
    }

    onInit(time: number = 1): void {
        this.animTime = time;
    }

    openAnim(): void {
        this.revealing = false;
        this.delay = 0;
        this.node.active = true;
    }

    closeAnim(): void {
        if (!this.node.active || this.revealing) return;
        this.revealing = true;
        this.delay = REVEAL_DELAY;
        this.progress = 0;
        this.updateOpening();
    }

    protected update(dt: number): void {
        this.water.node.angle -= dt * (12 + 36 * Math.sin(Math.PI * this.progress));
        if (!this.revealing && this.progress === 0) return;
        if (this.delay > 0) {
            this.delay -= dt;
            if (this.delay > 0) return;
            dt = -this.delay;
        }

        const step = this.animTime > 0 ? dt / this.animTime : 1;
        this.progress = clamp01(this.progress + (this.revealing ? step : -step));
        this.updateOpening();
        if (this.revealing && this.progress === 1) {
            this.node.active = false;
        }
    }

    private resize(): void {
        const size = view.getVisibleSize();
        this.node.getComponent(UITransform).setContentSize(size);
        this.diameter = Math.hypot(size.width, size.height) * 1.04;
        this.water.setContentSize(this.diameter, this.diameter);
        this.updateOpening();
    }

    private updateOpening(): void {
        const opening = easing.sineInOut(this.progress);
        const diameter = this.diameter * opening;
        this.animNode.setContentSize(diameter, diameter);
        const scale = diameter / (2 * FOAM_RADIUS);
        this.foam.setScale(scale, scale, 1);
        this.foam.angle = this.water.node.angle * 1.6;
        const zoom = 1 + 0.08 * (1 - opening);
        this.water.node.setScale(zoom, zoom, 1);
    }

    private drawFoam(g: Graphics): void {
        const r = FOAM_RADIUS;
        g.lineWidth = 16;
        g.strokeColor = new Color(153, 255, 239, 95);
        g.circle(0, 0, r);
        g.stroke();

        g.lineWidth = 4;
        g.strokeColor = new Color(255, 253, 217, 235);
        g.circle(0, 0, r);
        g.stroke();

        g.fillColor = new Color(255, 253, 225, 225);
        for (let i = 0; i < 5; i++) {
            const a = i * Math.PI * 2 / 5;
            const b = a + 0.85;
            g.arc(0, 0, r, a, b, true);
            g.quadraticCurveTo((r + 54) * Math.cos(a + 0.5), (r + 54) * Math.sin(a + 0.5),
                r * Math.cos(a), r * Math.sin(a));
            g.circle((r + 16) * Math.cos(b), (r + 16) * Math.sin(b), 4);
            g.circle((r + 22) * Math.cos(b + 0.05), (r + 22) * Math.sin(b + 0.05), 2);
        }
        g.fill();
    }
}
