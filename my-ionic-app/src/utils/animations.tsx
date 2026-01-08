import { Animation, createAnimation } from '@ionic/react';

export const customPageTransition = (_: HTMLElement, opts: any): Animation => {
  const DURATION = 400;

  const enteringEl = opts.enteringEl;
  const leavingEl = opts.leavingEl;

  const rootAnimation = createAnimation()
    .duration(DURATION)
    .easing('cubic-bezier(0.32, 0.72, 0, 1)');

  if (leavingEl) {
    const leavingAnimation = createAnimation()
      .addElement(leavingEl)
      .beforeStyles({
        'z-index': '1',
      })
      .fromTo('opacity', 1, 0)
      .fromTo('transform', 'translateX(0)', 'translateX(-10%)');

    rootAnimation.addAnimation(leavingAnimation);
  }

  if (enteringEl) {
    const enteringAnimation = createAnimation()
      .addElement(enteringEl)
      .beforeStyles({
        'z-index': '2',
      })
      .fromTo('opacity', 0, 1)
      .fromTo('transform', 'translateX(100%)', 'translateX(0)');

    rootAnimation.addAnimation(enteringAnimation);
  }

  return rootAnimation;
};

export const fadeTransition = (_: HTMLElement, opts: any): Animation => {
  const DURATION = 300;

  const enteringEl = opts.enteringEl;
  const leavingEl = opts.leavingEl;

  const rootAnimation = createAnimation()
    .duration(DURATION)
    .easing('ease-in-out');

  if (leavingEl) {
    const leavingAnimation = createAnimation()
      .addElement(leavingEl)
      .fromTo('opacity', 1, 0);

    rootAnimation.addAnimation(leavingAnimation);
  }

  if (enteringEl) {
    const enteringAnimation = createAnimation()
      .addElement(enteringEl)
      .fromTo('opacity', 0, 1);

    rootAnimation.addAnimation(enteringAnimation);
  }

  return rootAnimation;
};

export const modalEnterAnimation = (baseEl: HTMLElement): Animation => {
  const backdropAnimation = createAnimation()
    .addElement(baseEl.querySelector('ion-backdrop')!)
    .fromTo('opacity', 0.01, 0.4);

  const wrapperAnimation = createAnimation()
    .addElement(baseEl.querySelector('.modal-wrapper')!)
    .keyframes([
      { offset: 0, opacity: '0', transform: 'scale(0.8) translateY(100px)' },
      { offset: 0.5, opacity: '0.8', transform: 'scale(1.05) translateY(-20px)' },
      { offset: 1, opacity: '1', transform: 'scale(1) translateY(0)' }
    ]);

  return createAnimation()
    .addElement(baseEl)
    .easing('cubic-bezier(0.36, 0.66, 0.04, 1)')
    .duration(400)
    .addAnimation([backdropAnimation, wrapperAnimation]);
};

export const modalLeaveAnimation = (baseEl: HTMLElement): Animation => {
  const backdropAnimation = createAnimation()
    .addElement(baseEl.querySelector('ion-backdrop')!)
    .fromTo('opacity', 0.4, 0);

  const wrapperAnimation = createAnimation()
    .addElement(baseEl.querySelector('.modal-wrapper')!)
    .fromTo('opacity', 1, 0)
    .fromTo('transform', 'scale(1) translateY(0)', 'scale(0.9) translateY(100px)');

  return createAnimation()
    .addElement(baseEl)
    .easing('cubic-bezier(0.47, 0, 0.745, 0.715)')
    .duration(300)
    .addAnimation([backdropAnimation, wrapperAnimation]);
};
