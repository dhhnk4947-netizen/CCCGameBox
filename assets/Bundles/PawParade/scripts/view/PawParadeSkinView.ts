import { _decorator, Button, Label, Node, Sprite, SpriteFrame } from 'cc';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { PopView, TBundleName } from '../../../Common/Tea/UI/UIView';
const { ccclass } = _decorator;

@ccclass('PawParadeSkinView')
@TBundleName("PawParade")
export class PawParadeSkinView extends PopView {
    @Path('panel/closeBtn', Button)
    closeBtn: Button = null;
    @Path('panel/skinPreview/skinPatch', Sprite)
    skinPatch: Sprite = null;
    @Path('panel/skinNameText')
    skinNameText: Node = null;
    @Path('panel/previewNameLabel', Label)
    previewNameLabel: Label = null;
    @Path('panel/skinOptions/mintBtn', Button)
    mintBtn: Button = null;
    @Path('panel/skinOptions/berryBtn', Button)
    berryBtn: Button = null;
    @Path('panel/skinOptions/honeyBtn', Button)
    honeyBtn: Button = null;
    @Path('panel/skinOptions/lilacBtn', Button)
    lilacBtn: Button = null;
    @Path('panel/equipBtn', Button)
    equipBtn: Button = null;
    @Path('panel/equipBtn/equipText')
    equipText: Node = null;
    @Path('panel/equipBtn/lockedLabel')
    lockedLabel: Node = null;

    private mintPatch: SpriteFrame;

    onMount(): void {
        this.mintPatch = this.skinPatch.spriteFrame;
        this.closeBtn.node.on(Button.EventType.CLICK, this.hide, this);
        this.equipBtn.node.on(Button.EventType.CLICK, this.hide, this);
        this.mintBtn.node.on(Button.EventType.CLICK, () => this.preview(this.mintPatch), this);
        this.bindLockedSkin(this.berryBtn, 'berryPatch', '莓果红');
        this.bindLockedSkin(this.honeyBtn, 'honeyPatch', '蜂蜜黄');
        this.bindLockedSkin(this.lilacBtn, 'lilacPatch', '丁香紫');
    }

    onShow(): void {
        this.preview(this.mintPatch);
    }

    private bindLockedSkin(btn: Button, patchName: string, title: string): void {
        const patch = btn.node.getChildByName(patchName).getComponent(Sprite);
        btn.node.on(Button.EventType.CLICK, () => this.preview(patch.spriteFrame, title), this);
    }

    private preview(frame: SpriteFrame, lockedName = ''): void {
        const locked = !!lockedName;
        this.skinPatch.spriteFrame = frame;
        this.skinNameText.active = !locked;
        this.previewNameLabel.node.active = locked;
        this.previewNameLabel.string = lockedName;
        this.equipBtn.interactable = !locked;
        this.equipText.active = !locked;
        this.lockedLabel.active = locked;
    }
}
