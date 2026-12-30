import { _decorator, BlockInputEvents, Label, Layout, Node, tween, Tween, UIOpacity, UITransform, Vec3, view } from 'cc';
import { Path } from '../../Tea/decorators/tea.decorators';
import { TBundleName, TipView } from '../../Tea/UI/UIView';
const { ccclass } = _decorator;

@ccclass('CartoonTipView')
@TBundleName("Common")
export class CartoonTipView extends TipView {
    @Path('mask')
    mask: Node = null;
    @Path('mask/Label', Label)
    message: Label = null;

    private opacity: UIOpacity = null;

    onMount(): void {
        this.opacity = this.mask.addComponent(UIOpacity);
        // 提示展示期间仍可操作下方界面。
        this.node.getComponent(BlockInputEvents).enabled = false;
    }

    onInit(message: string): void {
        this.stopAnimation();
        this.message.string = message;
        this.resizeMask();

        this.opacity.opacity = 0;
        this.mask.setPosition(0, -36, 0);
        this.mask.setScale(0.84, 0.84, 1);
        tween(this.opacity)
            .to(0.14, { opacity: 255 })
            .delay(0.12 + this.timer)
            .to(0.22, { opacity: 0 })
            .start();
        tween(this.mask)
            .to(0.26, { position: Vec3.ZERO, scale: Vec3.ONE }, { easing: 'backOut' })
            .delay(this.timer)
            .to(0.22, { position: new Vec3(0, 50, 0), scale: new Vec3(0.95, 0.95, 1) }, { easing: 'quadIn' })
            .call(() => this.finishTip())
            .start();
    }

    private resizeMask(): void {
        const layout = this.mask.getComponent(Layout);
        const text = this.message.getComponent(UITransform);
        const maxWidth = view.getVisibleSize().width - layout.paddingLeft - layout.paddingRight - 64;
        this.message.overflow = Label.Overflow.NONE;
        this.message.updateRenderData(true);
        if (text.width > maxWidth) {
            this.message.overflow = Label.Overflow.RESIZE_HEIGHT;
            text.width = maxWidth;
            this.message.updateRenderData(true);
        }
        this.mask.getComponent(UITransform).height = Math.max(56, text.height + 6);
        layout.updateLayout(true);
    }

    private stopAnimation(): void {
        Tween.stopAllByTarget(this.mask);
        Tween.stopAllByTarget(this.opacity);
    }

    onHide(): void {
        this.stopAnimation();
        super.onHide();
    }
}
