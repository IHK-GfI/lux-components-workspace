# Lux-Chat-Popup

![Beispielbild #1 Lux-Chat-Popup](https://raw.githubusercontent.com/IHK-GfI/lux-components-workspace/main/projects/lux-components-wiki/Versions/v21/lux‐chat-popup-v21-img-1.png)

![Beispielbild #2 Lux-Chat-Popup](https://raw.githubusercontent.com/IHK-GfI/lux-components-workspace/main/projects/lux-components-wiki/Versions/v21/lux‐chat-popup-v21-img-2.png)

- [Lux-Chat-Popup](#lux-chat-popup)
  - [Overview / API](#overview--api)
    - [Allgemein](#allgemein)
  - [Beispiele](#beispiele)
    - [1. Einfacher Chat Popup](#1-einfacher-chat-popup)


## Overview / API

### Allgemein

| Name       | Beschreibung                                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Komponente | LuxChatPopup                                                                                                                        |
| Zweck      | Layout und FAB-Button für das Anzeigen eines Chats in einem typischen Popup Fenster, sowie Management von Layout je nach Screensize |

### Inputs und Outputs

| Model | Typ | Beschreibung |
| --- | --- | --- |
| luxChatOpened | boolean | Öffnet oder schließt das Popup; Änderungen werden über `luxChatOpenedChange` gemeldet. |
| luxFullScreen | boolean | Steuert die Vollbildansicht; Änderungen werden über `luxFullScreenChange` gemeldet. |

## Beispiele

### 1. Einfacher Chat Popup

Html

```html
<lux-chat-popup>
  <lux-chat
    ...
  ></lux-chat>
</lux-chat-popup>