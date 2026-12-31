import { _decorator, Button, Toggle } from 'cc';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { TBundleName } from '../../../Common/Tea/UI/UIView';
import { PawParadeAudioView } from '../PawParadeAudioView';
import { PawParadeGlobalContext } from '../PawParadeGlobalContext';
const { ccclass } = _decorator;

@ccclass('PawParadeSettingsView')
@TBundleName("PawParade")
export class PawParadeSettingsView extends PawParadeAudioView {
    @Path('panel/directionHintRow/directionHintToggle', Toggle)
    directionHintToggle: Toggle = null;
    @Path('panel/closeBtn', Button)
    closeBtn: Button = null;
    @Path('panel/confirmBtn', Button)
    confirmBtn: Button = null;

    onMount(): void {
        super.onMount();
        this.closeBtn.node.on(Button.EventType.CLICK, this.hide, this);
        this.confirmBtn.node.on(Button.EventType.CLICK, this.hide, this);
        this.directionHintToggle.node.on(Toggle.EventType.TOGGLE, (toggle: Toggle) => {
            this.setBool(PawParadeGlobalContext.HIDE_DIRECTION_KEY, !toggle.isChecked);
        }, this);
    }

    onShow(): void {
        super.onShow();
        this.directionHintToggle.setIsCheckedWithoutNotify(!this.getBool(PawParadeGlobalContext.HIDE_DIRECTION_KEY));
    }
}
