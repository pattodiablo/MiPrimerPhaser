class HelloScene extends Phaser.Scene {
  constructor() {
    super('hello');
    this.introComplete = false;
    this.logoRevealStarted = false;
    this.buttonVisible = false;
    this.buttonPulseScale = 1;
  }

  preload() {
    this.load.image('background', './src/Background.png');
    this.load.image('integrantes', './src/Integrantes.png');
    this.load.image('logo', './src/Logotipo.png');
    this.load.image('vinyl', './src/Vinilo.png');
    this.load.image('menu-left', './src/IntegranteIzquierda.png');
    this.load.image('menu-right', './src/IntegranteDerecha.png');
    this.load.image('discography-button', './src/BotonDiscografia.png');
    this.load.image('tickets-button', './src/BotonTickets.png');
    this.load.image('quito-title', './src/EnQuito.png');
    this.load.audio('intro-audio', './src/IntroAudio.mp3');
  }

  create() {
    this.background = this.add.image(0, 0, 'background').setOrigin(0);
    this.createStageLightTexture();
    this.stageLightCyan = this.add.image(0, 0, 'stage-light')
      .setTint(0x32d9ff)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setAlpha(0.3);
    this.stageLightAmber = this.add.image(0, 0, 'stage-light')
      .setTint(0xffa43a)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setAlpha(0.3);
    this.perspectiveFloor = this.add.graphics()
      .setBlendMode(Phaser.BlendModes.SCREEN);
    this.integrantes = this.add.image(
      0,
      0,
      'integrantes',
    );
    this.glitchCyan = this.add.image(0, 0, 'integrantes')
      .setTint(0x20ddff)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setAlpha(0);
    this.glitchMagenta = this.add.image(0, 0, 'integrantes')
      .setTint(0xff3d9a)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setAlpha(0);
    this.logo = this.add.image(0, 0, 'logo');
    this.enterButton = this.add.container(0, 0);
      this.buttonGlow = this.add.graphics();
    this.buttonBackground = this.add.graphics();
    this.enterLabel = this.add.text(0, 0, 'INGRESAR', {
      color: '#080808',
      fontFamily: 'Arial, sans-serif',
      fontSize: '58px',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.enterButton.add([this.buttonGlow, this.buttonBackground, this.enterLabel]);
    this.input.on('pointerdown', this.handleEnterPointerDown, this);
    this.input.on('pointermove', this.handleEnterPointerMove, this);
    this.audioToggle = document.querySelector('#audio-toggle');
    this.audioToggleHandler = () => {
      const muted = !this.sound.mute;
      this.sound.setMute(muted);
      this.audioToggle.classList.toggle('is-muted', muted);
      this.audioToggle.setAttribute('aria-pressed', String(muted));
      this.audioToggle.setAttribute('aria-label', muted ? 'Activar audio' : 'Silenciar audio');
      this.audioToggle.title = muted ? 'Activar audio' : 'Silenciar audio';
      if (muted && this.fallbackPulse) {
        this.fallbackPulse.stop();
        this.fallbackPulse = null;
        this.enterButton.setScale(1);
      } else {
        this.startFallbackPulse();
      }
    };
    this.audioToggle.addEventListener('click', this.audioToggleHandler);
    this.introAudio = this.sound.add('intro-audio');
    this.createMusicAnalyser();

    if (this.sound.locked) {
      this.sound.once(Phaser.Sound.Events.UNLOCKED, this.playIntroAudio, this);
    } else {
      this.playIntroAudio();
    }

    this.layout(this.scale.gameSize);
    this.startIntroAnimation();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
  }

  createMusicAnalyser() {
    const context = this.sound.context;
    if (!context || !this.introAudio.volumeNode) {
      return;
    }

    this.musicAnalyser = context.createAnalyser();
    this.musicAnalyser.fftSize = 2048;
    this.musicAnalyser.smoothingTimeConstant = 0.65;
    this.frequencyData = new Uint8Array(this.musicAnalyser.frequencyBinCount);
    this.bassBinCount = Math.min(
      this.frequencyData.length,
      Math.ceil(180 / (context.sampleRate / this.musicAnalyser.fftSize)),
    );

    const silentGain = context.createGain();
    silentGain.gain.value = 0;
    this.introAudio.volumeNode.connect(this.musicAnalyser);
    this.musicAnalyser.connect(silentGain);
    silentGain.connect(context.destination);
  }

  playIntroAudio() {
    this.introAudio.setVolume(1);
    this.introAudio.play();
    this.startFallbackPulse();
    this.tweens.add({
      targets: this.introAudio,
      volume: 0,
      delay: 28000,
      duration: 2000,
      onComplete: () => {
        this.introAudio.stop();
        if (this.fallbackPulse) {
          this.fallbackPulse.stop();
          this.fallbackPulse = null;
          this.enterButton.setScale(1);
        }
      },
    });
  }

  createStageLightTexture() {
    const texture = this.textures.createCanvas('stage-light', 512, 512);
    const context = texture.getContext();
    const gradient = context.createRadialGradient(256, 256, 8, 256, 256, 256);

    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.18)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 512, 512);
    texture.refresh();
  }

  startIntroAnimation() {
    this.logo.setAlpha(0).setScale(this.logoScale * 0.7);
    this.enterButton.setAlpha(0).setScale(0.9);
    this.logoRevealStarted = false;
    this.buttonVisible = false;
    this.integrantes.setAlpha(1);
    this.glitchCyan.setAlpha(0);
    this.glitchMagenta.setAlpha(0);
    this.integrantes.setY(-this.integrantes.displayHeight / 2);

    this.tweens.add({
      targets: this.integrantes,
      y: this.scale.gameSize.height / 2,
      duration: 1600,
      ease: 'Cubic.easeOut',
      onComplete: () => this.playHelmetGlitch(),
    });
  }

  playHelmetGlitch() {
    if (this.glitchEvent) {
      return;
    }

    let frame = 0;
    this.glitchEvent = this.time.addEvent({
      delay: 45,
      repeat: 11,
      callback: () => {
        const gameSize = this.scale.gameSize;
        const centerX = gameSize.width / 2;
        const centerY = gameSize.height / 2;
        const offsetX = Phaser.Math.Between(-10, 10);
        const offsetY = Phaser.Math.Between(-4, 4);
        const visible = frame % 3 !== 2;

        this.integrantes.setPosition(centerX + offsetX, centerY + offsetY);
        this.integrantes.setAlpha(visible ? 0.82 : 1);
        this.glitchCyan
          .setPosition(centerX - 8 - offsetX, centerY + offsetY)
          .setAlpha(visible ? 0.42 : 0);
        this.glitchMagenta
          .setPosition(centerX + 8 + offsetX, centerY - offsetY)
          .setAlpha(visible ? 0.35 : 0);
        frame += 1;
        if (frame === 12) {
          this.integrantes.setPosition(centerX, centerY).setAlpha(1);
          this.glitchCyan.setPosition(centerX, centerY).setAlpha(0);
          this.glitchMagenta.setPosition(centerX, centerY).setAlpha(0);
          this.glitchEvent = null;
          if (!this.logoRevealStarted) {
            this.logoRevealStarted = true;
            this.revealLogo();
          }
          if (!this.glitchLoop) {
            this.glitchLoop = this.time.addEvent({
              delay: 1600,
              loop: true,
              callback: () => this.playHelmetGlitch(),
            });
          }
        }
      },
    });
  }

  revealLogo() {
    this.tweens.add({
      targets: this.logo,
      alpha: 1,
      scaleX: this.logoScale,
      scaleY: this.logoScale,
      duration: 800,
      ease: 'Back.easeOut',
      onComplete: () => this.revealEnterButton(),
    });
  }

  revealEnterButton() {
    this.tweens.add({
      targets: this.enterButton,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 500,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.introComplete = true;
        this.buttonVisible = true;
        this.startFallbackPulse();
      },
    });
  }

  openMenu() {
    if (this.transitioning) {
      return;
    }

    this.transitioning = true;
    if (this.fallbackPulse) {
      this.fallbackPulse.stop();
      this.fallbackPulse = null;
    }
    this.introAudio.stop();
    this.audioToggle.removeEventListener('click', this.audioToggleHandler);
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.time.delayedCall(320, () => this.scene.start('menu'));
  }

  handleEnterPointerDown(pointer) {
    if (this.transitioning || !this.enterButton.visible || this.enterButton.alpha < 0.8) {
      return;
    }

    const halfWidth = (this.enterButtonWidth * this.enterButton.scaleX) / 2;
    const halfHeight = (this.enterButtonHeight * this.enterButton.scaleY) / 2;
    const insideButton = Math.abs(pointer.worldX - this.enterButton.x) <= halfWidth
      && Math.abs(pointer.worldY - this.enterButton.y) <= halfHeight;
    if (insideButton) {
      this.openMenu();
    }
  }

  handleEnterPointerMove(pointer) {
    if (this.transitioning || !this.enterButton.visible) {
      return;
    }

    const halfWidth = (this.enterButtonWidth * this.enterButton.scaleX) / 2;
    const halfHeight = (this.enterButtonHeight * this.enterButton.scaleY) / 2;
    const hovering = Math.abs(pointer.worldX - this.enterButton.x) <= halfWidth
      && Math.abs(pointer.worldY - this.enterButton.y) <= halfHeight;
    this.enterButton.setAlpha(hovering ? 0.88 : 1);
  }

  startFallbackPulse() {
    if (this.musicAnalyser || !this.buttonVisible || !this.introAudio.isPlaying || this.fallbackPulse) {
      return;
    }

    this.fallbackPulse = this.tweens.add({
      targets: this.enterButton,
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 250,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  update() {
    this.drawPerspectiveFloor();
    this.updateStageLights();
    this.updateHelmetGlitch();

    if (!this.musicAnalyser || !this.buttonVisible) {
      return;
    }

    if (!this.introAudio.isPlaying || this.sound.mute) {
      this.buttonPulseScale = 1;
      this.enterButton.setScale(1);
      return;
    }

    this.musicAnalyser.getByteFrequencyData(this.frequencyData);
    let bass = 0;
    for (let index = 1; index < this.bassBinCount; index += 1) {
      bass += this.frequencyData[index];
    }

    const averageBass = bass / Math.max(1, this.bassBinCount - 1);
    const pulse = Phaser.Math.Clamp(averageBass / 160, 0, 1);
    const targetScale = 1 + pulse * 0.12;
    this.buttonPulseScale = Phaser.Math.Linear(this.buttonPulseScale, targetScale, 0.3);
    this.enterButton.setScale(this.buttonPulseScale);
  }

  drawPerspectiveFloor() {
    const gameSize = this.scale.gameSize;
    const horizonY = gameSize.height * 0.72;
    const floorBottom = gameSize.height * 1.08;
    const centerX = gameSize.width / 2;
    const rowCount = 14;
    const columnCount = 18;
    const scroll = (this.time.now * 0.0003) % 1;
    const lineScale = Math.min(gameSize.width / 1152, gameSize.height / 648);

    this.perspectiveFloor.clear();

    for (let row = 0; row < rowCount; row += 1) {
      const depth = (row + scroll) / rowCount;
      const y = horizonY + (floorBottom - horizonY) * depth * depth;
      const color = row % 3 === 0 ? 0xff4bba : 0x32d9ff;
      const alpha = 0.12 + depth * 0.34;

      this.perspectiveFloor.lineStyle(4 * lineScale, color, alpha * 0.16);
      this.perspectiveFloor.lineBetween(0, y, gameSize.width, y);
      this.perspectiveFloor.lineStyle(1.2 * lineScale, color, alpha);
      this.perspectiveFloor.lineBetween(0, y, gameSize.width, y);
    }

    for (let column = 0; column <= columnCount; column += 1) {
      const bottomX = (gameSize.width * column) / columnCount;
      const color = column % 2 === 0 ? 0x32d9ff : 0xff4bba;

      this.perspectiveFloor.lineStyle(4 * lineScale, color, 0.045);
      this.perspectiveFloor.lineBetween(centerX, horizonY, bottomX, floorBottom);
      this.perspectiveFloor.lineStyle(1.2 * lineScale, color, 0.24);
      this.perspectiveFloor.lineBetween(centerX, horizonY, bottomX, floorBottom);
    }
  }

  updateHelmetGlitch() {
    if (!this.logoRevealStarted || this.glitchEvent) {
      return;
    }

    const gameSize = this.scale.gameSize;
    const centerX = gameSize.width / 2;
    const centerY = gameSize.height / 2;
    const offset = Math.sin(this.time.now * 0.02) * 2;

    this.glitchCyan
      .setPosition(centerX - 3 + offset, centerY)
      .setAlpha(0.12);
    this.glitchMagenta
      .setPosition(centerX + 3 - offset, centerY)
      .setAlpha(0.12);
  }

  updateStageLights() {
    const gameSize = this.scale.gameSize;
    const sweep = (Math.sin(this.time.now * 0.00045) + 1) / 2;
    const brightness = 0.22 + ((Math.sin(this.time.now * 0.0016) + 1) / 2) * 0.1;

    this.stageLightCyan
      .setPosition(gameSize.width * (0.2 + sweep * 0.24), gameSize.height * 0.4)
      .setAlpha(brightness);
    this.stageLightAmber
      .setPosition(gameSize.width * (0.8 - sweep * 0.24), gameSize.height * 0.4)
      .setAlpha(brightness);
  }

  onResize(gameSize) {
    if (!this.introComplete) {
      this.tweens.killTweensOf(this.integrantes);
      this.tweens.killTweensOf(this.logo);
      this.tweens.killTweensOf(this.enterButton);
      if (this.glitchEvent) {
        this.glitchEvent.remove();
        this.glitchEvent = null;
      }
      if (this.glitchLoop) {
        this.glitchLoop.remove();
        this.glitchLoop = null;
      }
    }
    this.layout(gameSize);
    if (!this.introComplete) {
      this.startIntroAnimation();
    }
  }

  layout(gameSize) {
    const centerX = gameSize.width / 2;
    const designScale = Math.min(gameSize.width / 1152, gameSize.height / 648);
    const integrantesScale = Math.min(
      gameSize.width / this.integrantes.width,
      gameSize.height / this.integrantes.height,
    );
    this.logoScale = designScale * 0.36;
    const buttonScale = 0.7;
    const buttonWidth = Math.min(gameSize.width * 0.88, 460 * designScale) * buttonScale;
    const buttonHeight = Math.min(gameSize.height * 0.24, 104 * designScale) * buttonScale;
    const buttonCenterY = gameSize.height * 0.865;
    this.enterButtonWidth = buttonWidth;
    this.enterButtonHeight = buttonHeight;

    this.background.setDisplaySize(gameSize.width, gameSize.height);
    this.stageLightCyan.setDisplaySize(gameSize.width * 1.35, gameSize.height * 1.35);
    this.stageLightAmber.setDisplaySize(gameSize.width * 1.35, gameSize.height * 1.35);
    this.integrantes
      .setPosition(centerX, gameSize.height / 2)
      .setScale(integrantesScale);
    this.glitchCyan
      .setPosition(centerX, gameSize.height / 2)
      .setScale(integrantesScale)
      .setAlpha(0);
    this.glitchMagenta
      .setPosition(centerX, gameSize.height / 2)
      .setScale(integrantesScale)
      .setAlpha(0);
    this.logo
      .setPosition(centerX, gameSize.height * 0.48)
      .setScale(this.logoScale);

    this.enterButton
      .setPosition(centerX, buttonCenterY)
      .setScale(1);
    this.buttonGlow
      .clear()
      .fillStyle(0x32d9ff, 0.08)
      .fillRoundedRect(
        -buttonWidth / 2 - 22 * designScale * buttonScale,
        -buttonHeight / 2 - 22 * designScale * buttonScale,
        buttonWidth + 44 * designScale * buttonScale,
        buttonHeight + 44 * designScale * buttonScale,
        34 * designScale * buttonScale,
      )
      .fillStyle(0x32d9ff, 0.14)
      .fillRoundedRect(
        -buttonWidth / 2 - 11 * designScale * buttonScale,
        -buttonHeight / 2 - 11 * designScale * buttonScale,
        buttonWidth + 22 * designScale * buttonScale,
        buttonHeight + 22 * designScale * buttonScale,
        28 * designScale * buttonScale,
      )
      .fillStyle(0x32d9ff, 0.2)
      .fillRoundedRect(
        -buttonWidth / 2 - 4 * designScale * buttonScale,
        -buttonHeight / 2 - 4 * designScale * buttonScale,
        buttonWidth + 8 * designScale * buttonScale,
        buttonHeight + 8 * designScale * buttonScale,
        24 * designScale * buttonScale,
      );
    this.buttonBackground
      .clear()
      .fillStyle(0xfffcf4)
      .fillRoundedRect(
        -buttonWidth / 2,
        -buttonHeight / 2,
        buttonWidth,
        buttonHeight,
        22 * designScale,
      );
    this.enterLabel
      .setPosition(0, 0)
      .setFontSize(`${58 * designScale * buttonScale}px`);
  }
}

class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  create() {
    this.background = this.add.image(0, 0, 'background').setOrigin(0);
    this.vinyl = this.add.image(0, 0, 'vinyl');
    this.tweens.add({
      targets: this.vinyl,
      angle: 360,
      duration: 18000,
      repeat: -1,
      ease: 'Linear',
    });
    this.leftFigure = this.add.image(0, 0, 'menu-left');
    this.rightFigure = this.add.image(0, 0, 'menu-right');
    this.logo = this.add.image(0, 0, 'logo');
    this.discographyButton = this.add.image(0, 0, 'discography-button')
      .setInteractive({ useHandCursor: true });
    this.ticketsButton = this.add.image(0, 0, 'tickets-button')
      .setInteractive({ useHandCursor: true });
    this.quitoTitle = this.add.image(0, 0, 'quito-title');
    this.notice = null;

    this.bindButton(this.discographyButton, 'Discografía');
    this.bindButton(this.ticketsButton, 'Tickets');
    this.layout(this.scale.gameSize);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    });
    this.cameras.main.fadeIn(650, 0, 0, 0);

    const audioToggle = document.querySelector('#audio-toggle');
    this.audioToggleHandler = () => {
      const muted = !this.sound.mute;
      this.sound.setMute(muted);
      audioToggle.classList.toggle('is-muted', muted);
      audioToggle.setAttribute('aria-pressed', String(muted));
      audioToggle.setAttribute('aria-label', muted ? 'Activar audio' : 'Silenciar audio');
      audioToggle.title = muted ? 'Activar audio' : 'Silenciar audio';
    };
    audioToggle.addEventListener('click', this.audioToggleHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audioToggle.removeEventListener('click', this.audioToggleHandler);
    });
  }

  bindButton(button, label) {
    button.on('pointerover', () => {
      this.tweens.add({
        targets: button,
        scaleX: button.baseScale * 1.04,
        scaleY: button.baseScale * 1.04,
        duration: 120,
      });
    });
    button.on('pointerout', () => {
      this.tweens.add({
        targets: button,
        scaleX: button.baseScale,
        scaleY: button.baseScale,
        duration: 120,
      });
    });
    button.on('pointerdown', () => this.showNotice(`${label}: sección próximamente`));
  }

  showNotice(message) {
    if (this.notice) {
      this.notice.destroy();
    }
    this.notice = this.add.text(
      this.scale.gameSize.width / 2,
      this.scale.gameSize.height * 0.96,
      message,
      {
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: `${Math.max(14, Math.min(20, this.scale.gameSize.width * 0.018))}px`,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        padding: { x: 16, y: 9 },
      },
    ).setOrigin(0.5, 1).setAlpha(0);
    this.tweens.add({
      targets: this.notice,
      alpha: 1,
      duration: 180,
      hold: 1500,
      yoyo: true,
      onComplete: () => {
        this.notice?.destroy();
        this.notice = null;
      },
    });
  }

  onResize(gameSize) {
    this.layout(gameSize);
  }

  layout(gameSize) {
    const { width, height } = gameSize;
    const portrait = width < height * 0.9;
    const centerX = width / 2;
    const vinylSize = Math.min(width * 0.9, height * 0.84);
    const sideHeight = portrait
      ? Math.min(height * 0.49, width * 1.05)
      : Math.min(height * 0.76, width * 0.76);
    const buttonWidth = portrait ? width * 0.72 : width * 0.36;
    const buttonHeight = buttonWidth * (154 / 463);
    const logoWidth = portrait ? width * 0.68 : Math.min(width * 0.4, height * 0.72);
    const titleWidth = portrait ? width * 0.94 : Math.min(width * 0.34, height * 0.62);

    this.background.setPosition(0, 0).setDisplaySize(width, height);
    this.vinyl.setPosition(centerX, height * (portrait ? 0.43 : 0.5))
      .setDisplaySize(vinylSize, vinylSize);
    this.leftFigure.setPosition(width * (portrait ? 0.035 : 0.08), height / 2)
      .setDisplaySize(sideHeight * (254 / 530), sideHeight);
    this.rightFigure.setPosition(width * (portrait ? 0.965 : 0.92), height / 2)
      .setDisplaySize(sideHeight * (246 / 530), sideHeight);
    this.logo.setPosition(centerX, height * (portrait ? 0.19 : 0.25))
      .setDisplaySize(logoWidth, logoWidth * (1024 / 1536));

    if (portrait) {
      this.discographyButton.setPosition(centerX, height * 0.59)
        .setDisplaySize(buttonWidth, buttonHeight);
      this.ticketsButton.setPosition(centerX, height * 0.76)
        .setDisplaySize(buttonWidth, buttonHeight);
    } else {
      this.discographyButton.setPosition(width * 0.32, height * 0.61)
        .setDisplaySize(buttonWidth, buttonHeight);
      this.ticketsButton.setPosition(width * 0.68, height * 0.61)
        .setDisplaySize(buttonWidth, buttonHeight);
    }
    this.discographyButton.baseScale = this.discographyButton.scaleX;
    this.ticketsButton.baseScale = this.ticketsButton.scaleX;
    this.quitoTitle.setPosition(centerX, height * (portrait ? 0.92 : 0.82))
      .setDisplaySize(titleWidth, titleWidth * (756 / 1344));
    if (this.notice) {
      this.notice.setPosition(centerX, height * 0.96);
    }
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#18202c',
  scale: {
    mode: Phaser.Scale.RESIZE,
  },
  scene: [HelloScene, MenuScene],
});
