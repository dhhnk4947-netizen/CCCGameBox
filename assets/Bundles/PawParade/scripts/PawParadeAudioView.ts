import { Toggle } from 'cc';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import { PopView } from '../../Common/Tea/UI/UIView';

export abstract class PawParadeAudioView extends PopView {
    @Path('panel/musicRow/musicToggle', Toggle)
    musicToggle: Toggle = null;
    @Path('panel/soundRow/soundToggle', Toggle)
    soundToggle: Toggle = null;

    onMount(): void {
        this.musicToggle.node.on(Toggle.EventType.TOGGLE, (toggle: Toggle) => this.setBgmEnabled(toggle.isChecked), this);
        this.soundToggle.node.on(Toggle.EventType.TOGGLE, (toggle: Toggle) => this.setSfxEnabled(toggle.isChecked), this);
    }

    onShow(): void {
        this.musicToggle.setIsCheckedWithoutNotify(this.isBgmEnabled());
        this.soundToggle.setIsCheckedWithoutNotify(this.isSfxEnabled());
    }
}
