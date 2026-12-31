;(() => {
  const p = __petasos,
    {modules} = p
  modules.NativeUnimoduleProxy = {
    viewManagersMetadata: {},
    exportedMethods: {},
    modulesConstants: {},
  }
  modules.NativeModulesProxy = {}
  modules.MmkvPlatformContext = {
    getBaseDirectory: () => '/tmp/mmkv',
    getAppGroupDirectory: () => undefined,
  }
  globalThis.mmkvCreateNewInstance = cfg => modules.MmkvCxx.createMMKV(cfg)
  modules.MmkvCxx = {
    initialize() {
      return true
    },
    createMMKV({id = 'mmkv.default'} = {}) {
      const store = p.persistentMap('mmkv:' + id)
      const listeners = new Set()
      const notify = key => listeners.forEach(fn => fn(key))
      return {
        set(key, value) {
          store.set(key, JSON.stringify(value))
          notify(key)
        },
        getString(key) {
          const v = store.get(key)
          return v == null ? undefined : JSON.parse(v)
        },
        getNumber(key) {
          const v = store.get(key)
          return v == null ? undefined : Number(JSON.parse(v))
        },
        getBoolean(key) {
          const v = store.get(key)
          return v == null ? undefined : Boolean(JSON.parse(v))
        },
        getBuffer(key) {
          return undefined
        },
        contains(key) {
          return store.has(key)
        },
        delete(key) {
          store.delete(key)
          notify(key)
        },
        getAllKeys() {
          return [...store.keys()]
        },
        clearAll() {
          for (const k of [...store.keys()]) {
            store.delete(k)
            notify(k)
          }
        },
        recrypt() {},
        trim() {},
        size: 0,
        addOnValueChangedListener(fn) {
          listeners.add(fn)
          return {
            remove() {
              listeners.delete(fn)
            },
          }
        },
      }
    },
  }
})()
;(() => {
  const {expoModule, plain, persistentMap} = __petasos
  expoModule('ExpoPlatformInfo', {
    getIsReducedMotionEnabled: () => false,
    setAudioActive() {},
    setAudioCategory() {},
  })
  const prefs = persistentMap('bsky:shared-prefs')
  const readPref = k => {
    const v = prefs.get(k)
    return v == null ? null : JSON.parse(v)
  }
  expoModule('ExpoBlueskySharedPrefs', {
    getString: k => {
      const v = readPref(k)
      return typeof v === 'string' ? v : null
    },
    getBool: k => {
      const v = readPref(k)
      return typeof v === 'boolean' ? v : null
    },
    getNumber: k => {
      const v = readPref(k)
      return typeof v === 'number' ? v : null
    },
    setValue(k, v) {
      prefs.set(k, JSON.stringify(v))
    },
    removeValue(k) {
      prefs.delete(k)
    },
    addToSet(k, v) {
      const s = new Set(readPref(k) ?? [])
      s.add(v)
      prefs.set(k, JSON.stringify([...s]))
    },
    removeFromSet(k, v) {
      const s = new Set(readPref(k) ?? [])
      s.delete(v)
      prefs.set(k, JSON.stringify([...s]))
    },
    setContains(k, v) {
      return new Set(readPref(k) ?? []).has(v)
    },
  })
  expoModule('ExpoBlueskyVisibilityView', {
    updateActiveViewAsync: async () => {},
  })
  expoModule('ExpoBlueskyGifView', {prefetchAsync: async () => {}})
  expoModule('ExpoBackgroundNotificationHandler', {
    getAllPrefsAsync: async () => ({}),
    setBadgeCountAsync: async () => {},
  })
  const openSheets = new Set()
  const dismissSheet = inst => {
    openSheets.delete(inst)
    inst.props?.onStateChange?.({nativeEvent: {state: 'closed'}})
    return Promise.resolve()
  }
  expoModule('BottomSheet', {
    dismissAll: async () => {
      for (const inst of [...openSheets]) dismissSheet(inst)
    },
    ViewPrototypes: {
      BottomSheet: {
        dismiss() {
          return dismissSheet(this)
        },
      },
    },
  })
  ;(__petasos.viewConfigs ??= Object.create(null)).BottomSheet = () => ({
    directEventTypes: {
      onAttemptDismiss: {registrationName: 'onAttemptDismiss'},
      onSnapPointChange: {registrationName: 'onSnapPointChange'},
      onStateChange: {registrationName: 'onStateChange'},
      onPresentationSizeChange: {registrationName: 'onPresentationSizeChange'},
    },
    validAttributes: {
      fullHeight: true,
      cornerRadius: true,
      containerBackgroundColor: true,
      colorScheme: true,
      minHeight: true,
      maxHeight: true,
      contentScrollViewTag: true,
      preventDismiss: true,
      preventExpansion: true,
      popover: true,
      popoverWidth: true,
      sourceViewTag: true,
    },
  })
  expoModule('ExpoBlueskyWidgetInfo', {
    getInstalledWidgetsAsync: async () => [],
    isInstalled: async () => false,
  })
  expoModule('EmojiPicker', {})
  expoModule('ExpoBlueskyPeekMenu', {})
  expoModule('ExpoPasteInput', {})
  expoModule('BlueskyVideo', {updateActiveVideoViewAsync: async () => {}})
  plain
    .add('ViewManagerAdapter_ExpoBlueskyVisibilityView')
    .add('ViewManagerAdapter_ExpoBlueskyGifView')
    .add('ViewManagerAdapter_BottomSheet')
    .add('ViewManagerAdapter_ExpoScrollEdgeEffect')
    .add('ViewManagerAdapter_BlueskyVideo')
    .add('ViewManagerAdapter_ExpoBlueskyPeekMenu')
    .add('ViewManagerAdapter_ExpoPasteInput')
    .add('ScrollForwarderView')

  // @bsky.app/react-native-uitextview (iOS selectable post text)
  const p = __petasos,
    {view, views, controls} = p
  const parseCssColor = c => {
    if (typeof c === 'number') return c >>> 0
    if (typeof c !== 'string') return 0xff0b0f14
    const s = c.trim()
    if (s.startsWith('#')) {
      const hex = s.slice(1)
      if (hex.length === 3)
        return (
          (0xff000000 |
            parseInt(
              hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2],
              16,
            )) >>>
          0
        )
      if (hex.length === 6) return (0xff000000 | parseInt(hex, 16)) >>> 0
      if (hex.length === 8)
        return (
          ((parseInt(hex.slice(6, 8), 16) << 24) |
            parseInt(hex.slice(0, 6), 16)) >>>
          0
        )
    }
    const hsl = s.match(
      /^hsla?\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%(?:[,/\s]+([\d.]+))?\s*\)$/i,
    )
    if (hsl) {
      const h = (+hsl[1] % 360) / 360,
        sat = +hsl[2] / 100,
        l = +hsl[3] / 100,
        a = hsl[4] != null ? Math.round(+hsl[4] * 255) : 255
      const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat,
        pv = 2 * l - q
      const hue = t => {
        t = (t + 1) % 1
        return t < 1 / 6
          ? pv + (q - pv) * 6 * t
          : t < 1 / 2
            ? q
            : t < 2 / 3
              ? pv + (q - pv) * (2 / 3 - t) * 6
              : pv
      }
      const r = Math.round(hue(h + 1 / 3) * 255),
        g = Math.round(hue(h) * 255),
        b = Math.round(hue(h - 1 / 3) * 255)
      return ((a << 24) | (r << 16) | (g << 8) | b) >>> 0
    }
    const rgb = s.match(
      /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)$/i,
    )
    if (rgb) {
      const a = rgb[4] != null ? Math.round(+rgb[4] * 255) : 255
      return (
        ((a << 24) |
          (Math.round(+rgb[1]) << 16) |
          (Math.round(+rgb[2]) << 8) |
          Math.round(+rgb[3])) >>>
        0
      )
    }
    return 0xff0b0f14
  }
  views.RNUITextViewChild = f => {
    controls.set(f, {props: {style: {display: 'none'}}, draw: []})
  }
  views.RNUITextView = f => {
    const props = view.props(f)
    const style = view.style(f)
    let text = ''
    const walk = node => {
      for (let c = node?.child; c; c = c.sibling) {
        if (c.tag === 6 && typeof c.memoizedProps === 'string')
          text += c.memoizedProps
        else if (c.type === 'RNUITextViewChild' || c.type === 'RCTRawText')
          text += c.memoizedProps?.text ?? ''
        else walk(c)
      }
    }
    walk(f)
    const fontSize = style.fontSize || 15
    const weight =
      style.fontWeight === 'bold' ? 700 : Number(style.fontWeight) || 400
    const lineHeight = style.lineHeight || Math.ceil(fontSize * 1.3)
    const color = parseCssColor(style.color)
    const rect = view.rect(f)
    const maxW = rect.width > 10 ? rect.width : p.device.width - 76
    const {lines} = text
      ? p.lines(text, fontSize, weight, maxW, props.numberOfLines)
      : {lines: []}
    const h = lines.length ? Math.max(lineHeight, lines.length * lineHeight) : 0
    if (h > 0 && Math.abs(rect.height - h) > 1 && f.stateNode?.node) {
      nativeFabricUIManager.setNativeProps(f.stateNode.node, {minHeight: h})
    }
    controls.set(f, {
      props: {...props, role: 'text', text, accessible: true},
      draw: lines.map((line, i) =>
        p.label(line, fontSize, color, [0, i * lineHeight, maxW, lineHeight], {
          weight,
          left: true,
        }),
      ),
    })
  }
})()
