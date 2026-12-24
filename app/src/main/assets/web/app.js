/* Brújula: local check-ins, a directly editable radar, and private reflections. */
(() => {
  'use strict';
  const C = window.BrujulaCore;
  const $ = (q, root = document) => root.querySelector(q);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const strings = {
    es: {
      notePasteTooLong: "El texto no cabe en la nota. Pega un fragmento más corto.",
      backupAttention: "Revisa tus copias de seguridad",
      autoEnable: "Activar copias automáticas",
      autoChoose: "Elegir carpeta",
      autoRetry: "Hacer una copia ahora",
      autoDisable: "Desactivar copias automáticas",
      autoStopTitle: "¿Desactivar las copias automáticas?",
      autoStopBody: "Brújula olvidará la carpeta y la clave en este dispositivo. Las copias anteriores seguirán en la carpeta. Conserva la clave para poder abrirlas.",
      autoGuide: "Elige una carpeta local o sincronizada. Brújula guardará la primera copia ahora y conservará las tres últimas de este dispositivo tras los cambios. Tu proveedor se encarga de la sincronización.",
      autoUnavailable: "Aquí no se puede escribir automáticamente en una carpeta. Guarda una copia cifrada en el lugar que prefieras.",
      autoLast: "Última copia en la carpeta",
      autoFailed: "No se pudo actualizar la copia. Comprueba el acceso a la carpeta o guarda una copia manual.",
      autoPrune: "No se pudieron eliminar todas las versiones antiguas. Revisa los permisos de la carpeta.",
      autoBusy: "Guardando la copia…",
      autoWaiting: "Primera copia pendiente",
      keyTitle: "Guarda tu clave de recuperación",
      keyLabel: "Clave de recuperación",
      keyExplain: "Guárdala por separado, por ejemplo, en tu gestor de contraseñas. Solo se muestra ahora. Sin ella nadie podrá recuperar tus datos si pierdes el dispositivo.",
      keySingle: "Esta clave abre únicamente la copia que vas a guardar.",
      keyCopy: "Copiar clave",
      keyCopied: "Clave copiada",
      keySelect: "Selecciona la clave y cópiala manualmente.",
      keySaved: "He guardado la clave en un lugar seguro",
      keyExisting: "Las copias manuales usan la misma clave de recuperación.",
      keyUnlock: "Abrir copia cifrada",
      keyUnlockHelp: "Introduce la clave que guardaste al crear la copia. Podrás revisar la importación antes de sustituir tus datos.",
      keyError: "No se pudo abrir la copia. Comprueba la clave y el archivo. Tus datos siguen intactos.",
      encryptedSave: "Guardar copia cifrada",
      backupInfo: "Incluye la rueda, las notas y el historial. También puedes restaurar copias antiguas de Brújula.",
      recoveryWarning: "El archivo de recuperación se guarda sin cifrar. Guárdalo en un lugar privado.",
      updatesLabel: 'Avisos de actualización',
      updatesInfo: 'Si los activas, Brújula consultará GitHub una vez al día y te avisará cuando haya una versión nueva. GitHub verá tu dirección IP. Tus notas y puntuaciones no se envían.',
      updatesFailed: 'No se pudieron configurar los avisos. Vuelve a intentarlo.',
      clearExternal: "Las copias automáticas se detendrán y los archivos externos se conservarán.",
      cryptoUnavailable: "El cifrado no está disponible en este dispositivo. Prueba con la app o un navegador actualizado.",
      dictate: "Dictar",
      stopDictation: "Detener",
      listening: "Escuchando en este dispositivo…",
      voiceStarting: "Preparando el dictado local…",
      voiceFinishing: "Terminando la transcripción…",
      voiceKeyboard: "Toca el micrófono del teclado para dictar. El teclado puede usar internet.",
      voiceWindows: "Para usar el dictado de Windows, pulsa Windows + H. Requiere internet.",
      voiceMac: "En el menú Edición, elige Iniciar dictado. El sistema puede usar internet.",
      voiceSystem: "Puedes usar el dictado de tu sistema. Puede requerir internet.",
      voiceDenied: "Brújula necesita permiso para dictar con el micrófono.",
      voiceUnavailable: "El dictado local no está disponible en este idioma o dispositivo.",
      voiceEmpty: "No se ha detectado voz. Vuelve a intentarlo.",
      voiceTooLong: "No cabe todo el dictado. Copia la parte que quieras conservar.",
      scoreLabel: "Puntuación",
      guide: "Guía",
      noteFull: "Has alcanzado el límite de 20.000 caracteres.",
      noteSaved: "Guardado",
      areaNext: "Área siguiente",
      areaPrevious: "Área anterior",
      noteAction: "Escribir una nota",
      retrySave:"Reintentar guardado",
      recoveryExport:"Exportar datos conservados (copia de recuperación)",
      unsavedEdits:" Tus últimos cambios solo están en memoria. Mantén esta página abierta hasta guardarlos o exportarlos.",
      storedKept:" Se han conservado los últimos datos guardados.",
      reloadStored:"Volver a cargar los datos guardados",
      notSaved:"Sin guardar",
      retryExport:"Reintentar exportación pendiente",
      retryLoad:"Volver a cargar",
      backupNotReady:"Copia no disponible",
      pendingBackup:"No se pudo abrir la copia pendiente. Vuelve a cargarla o cancela la transferencia. Tus reflexiones guardadas no han cambiado.",
      retryBackup:"Volver a cargar la copia",
      recoverySuffix:" (copia de recuperación)",
      wheel:'Mi rueda', history:'Historial', notes:'Notas', settings:'Ajustes', eyebrow:'UN MOMENTO PARA TI',
      heading:'Tu vida, <br>en perspectiva.', subtitle:'No necesitas una rueda perfecta. Solo un momento para escuchar cómo estás.',
      yourWheel:'TU RUEDA DE LA VIDA', chartTip:'Toca un área o arrastra un punto para ajustar su valor',
      average:'MEDIA PERSONAL', focus:'UN POCO MÁS DE CUIDADO', focusFoot:'Un espacio al que puedes volver', averageFoot:'Ocho áreas, tu propia perspectiva',
      areas:'Tus ocho áreas', editHint:'De 0 a 10 · toca para editar', save:'Guardar evaluación', local:'Guardado en tu dispositivo. Sin cuenta.',
      savedDraft:'Guardado automático', score:'¿Cómo te sientes en esta área?', low:'Nada bien', high:'Muy bien',
      checkIn:'evaluación guardada', navigation:'Navegación principal', timeRequired:'Elige una hora para el recordatorio.',
      noteLabel:'Tu reflexión', notePlaceholder:'Escribe sobre lo que te importa en este aspecto de tu vida.', done:'Listo', previous:'Anterior', next:'Siguiente',
      reflectionPrompts:'Preguntas para reflexionar', reflectionActions:'¿Qué has hecho últimamente para mejorar este aspecto de tu vida?', reflectionPossibilities:'¿Qué más podrías haber intentado o qué te lo ha impedido?', reflectionNextStep:'¿Qué pequeño paso te gustaría dar ahora?', reflectionOptional:'Estas preguntas son opcionales. Utiliza las que te ayuden a reflexionar.',
      saveTitle:'Una pausa para recordar', saveCopy:'Guarda tus ocho puntuaciones y sus notas como una nueva evaluación. Podrás volver a ella en el historial.',
      titleLabel:'Dale un nombre (opcional)', titlePlaceholder:'Por ejemplo, el inicio de una nueva etapa', defaultTitle:'Mi evaluación', saveConfirm:'Guardar este momento',
      saved:'Evaluación guardada', cancel:'Cancelar', close:'Cerrar', initial:'Mi punto de partida', historyEyebrow:'TU CAMINO, A TU RITMO',
      historyHeading:'Cada momento cuenta.', historyCopy:'Observa cómo cambian tus prioridades. Tu historial cuenta tu historia, sin juzgarla.',
      evolution:'Tu evolución', metric:'Ver', overall:'Media general', checkIns:'evaluaciones guardadas', emptyHistory:'Aquí aparecerán tus evaluaciones. Guarda un momento desde Mi rueda.',
      notesHeading:'Tus notas', notesCopy:'Escribe o dicta en cualquier área. Tus notas se guardan al momento y se incluyen en la próxima evaluación.',
      emptyNote:'Añade una reflexión…', compare:'Comparar con', noCompare:'Sin comparación', snapshot:'Evaluación guardada', useDraft:'Usar como borrador',
      useTitle:'Volver a este momento', useCopy:'Se sustituirán las puntuaciones y notas del borrador actual por las de esta evaluación. El historial se conservará.',
      useConfirm:'Sustituir borrador', draftRestored:'Evaluación copiada al borrador', delete:'Eliminar evaluación', deleteTitle:'¿Eliminar este momento?',
      deleteCopy:'Se eliminará esta evaluación y sus notas del historial. Tu borrador no cambiará. Esta acción no se puede deshacer.', deleted:'Evaluación eliminada',
      privacyPolicy:'Política de privacidad', language:'Idioma', privacy:'Tu espacio privado', privacyCopy:'Tus reflexiones se guardan en este dispositivo. Brújula funciona sin cuenta, anuncios ni analítica.',
      backup:'Copias de seguridad',
      import:'Restaurar copia de seguridad', version:'Brújula 1.4.1 · Un lugar para volver a ti.', exported:'Copia de seguridad exportada',
      transferBusy:'Termina o cancela la operación de copia de seguridad actual antes de iniciar otra.',
      exportFailed:'No se pudo exportar la copia. Inténtalo de nuevo.', importFailed:'No se pudo leer la copia de seguridad.', invalidBackup:'La copia no es válida o no es compatible con esta versión.',
      importTitle:'¿Restaurar esta copia?', importCopy:'Se sustituirán el borrador, las notas y todo el historial de este dispositivo por el contenido de la copia.', importConfirm:'Restaurar los datos', imported:'Copia restaurada',
      storageError:'No se pudo guardar. Conserva esta pantalla y exporta una copia.', limit:'Has alcanzado el límite de 5.000 evaluaciones. Exporta una copia antes de eliminar alguna.',
      today:'Hoy', compareLegend:'Comparación', currentLegend:'Esta evaluación', savedAt:'Guardada', unrecorded:'Cambios desde la última evaluación', caughtUp:'Coincide con la última evaluación',
      fatal:'No se pudieron leer tus datos. No se han sobrescrito. Cierra y vuelve a abrir Brújula.', webBackup:'Esta función está disponible en la aplicación Android.',
      chartLabel:'Rueda de la vida. Ocho puntuaciones de cero a diez.', trendLabel:'Evolución de las evaluaciones guardadas', noteAt:'Las notas pertenecen a esta evaluación.',
      importCount:'Evaluaciones en la copia', exportOriginal:'Exportar los datos conservados',
      unanswered:'Sin valorar', startHint:'Elige un área para empezar. Valora las ocho para guardar una evaluación.', completeFirst:'Valora las ocho áreas antes de guardar una evaluación.', partialAverage:'Media de las áreas valoradas',
      reminders:'Recordatorio de reflexión', reminderShortcut:'Recordatorios', reminderIntro:'Un pequeño espacio para volver a ti. Elige cuándo quieres recibir una notificación.', reminderEnabled:'Activar recordatorio', frequency:'Frecuencia', daily:'Cada día', weekly:'Un día de la semana', monthly:'Un día del mes', atTime:'Hora', weekday:'Día de la semana', monthDay:'Día del mes',
      monthHint:'Si ese día no existe en un mes, se usará su último día.', timingHint:'La hora es aproximada: Android puede retrasar el aviso por ahorro de batería. Si fuerzas la detención de la app, vuelve a abrirla para reactivar los avisos.',
      reminderApply:'Guardar recordatorio', reminderSaved:'Recordatorio programado', reminderDisabled:'Recordatorio desactivado', reminderFailed:'No se pudo guardar el recordatorio. Inténtalo de nuevo.', reminderBlocked:'Las notificaciones están bloqueadas. Actívalas en los ajustes de Android.', androidNotifications:'Permisos de notificaciones', reminderNext:'Próximo aviso previsto', reminderOff:'Desactivado', reminderStateOn:'Activado',
      clearData:'Borrar datos y empezar de cero', clearTitle:'¿Empezar de cero?', clearCopy:'Se borrarán todas las puntuaciones, notas y evaluaciones de este dispositivo. También se desactivarán el recordatorio y los avisos de actualización. Exporta una copia antes si quieres conservarlas. Esta acción no se puede deshacer.', clearConfirm:'Borrar mis datos', cleared:'Tus datos se han borrado. Puedes empezar de cero.',
      weekdays:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo']
    },
    en: {
      notePasteTooLong: "This text won’t fit in the note. Paste a shorter passage.",
      backupAttention: "Check your backups",
      autoEnable: "Set up automatic backups",
      autoChoose: "Choose a folder",
      autoRetry: "Back up now",
      autoDisable: "Turn off automatic backups",
      autoStopTitle: "Turn off automatic backups?",
      autoStopBody: "Brújula will forget the folder and key on this device. Existing files will stay in the folder. Keep your key to open them.",
      autoGuide: "Choose a local or synced folder. Brújula will save the first backup now and keep the latest three from this device as you make changes. Your provider handles syncing.",
      autoUnavailable: "Automatic folder access is unavailable here. Save an encrypted backup wherever you like.",
      autoLast: "Last backup in the folder",
      autoFailed: "Couldn’t update the backup. Check folder access or save a manual backup.",
      autoPrune: "Some older versions couldn’t be removed. Check folder permissions.",
      autoBusy: "Saving backup…",
      autoWaiting: "Waiting for the first backup",
      keyTitle: "Save your recovery key",
      keyLabel: "Recovery key",
      keyExplain: "Save it separately, for example in your password manager. It’s only shown now. If you lose your device and this key, no one can recover your data.",
      keySingle: "This key opens only the backup you’re about to save.",
      keyCopy: "Copy key",
      keyCopied: "Key copied",
      keySelect: "Select the key and copy it manually.",
      keySaved: "I’ve saved the key somewhere safe",
      keyExisting: "Manual backups use the same recovery key.",
      keyUnlock: "Unlock encrypted backup",
      keyUnlockHelp: "Enter the key you saved when you created this backup. You can review the import before replacing your data.",
      keyError: "Couldn’t open the backup. Check your key and the file. Your data is unchanged.",
      encryptedSave: "Save encrypted backup",
      backupInfo: "Includes your wheel, notes and history. You can also restore older Brújula backups.",
      recoveryWarning: "The recovery file is unencrypted. Store it somewhere private.",
      updatesLabel: 'Update alerts',
      updatesInfo: 'If enabled, Brújula checks GitHub once a day and lets you know when a new version is available. GitHub sees your IP address. Your notes and scores are never sent.',
      updatesFailed: 'Could not set up update alerts. Please try again.',
      clearExternal: "Automatic backups will stop. Existing external files will be kept.",
      cryptoUnavailable: "Encryption is unavailable here. Try the app or an up-to-date browser.",
      dictate: "Dictate",
      stopDictation: "Stop",
      listening: "Listening on this device…",
      voiceStarting: "Preparing on-device dictation…",
      voiceFinishing: "Finishing transcription…",
      voiceKeyboard: "Tap the microphone on your keyboard to dictate. Your keyboard may use the internet.",
      voiceWindows: "Press Windows + H for Windows voice typing. It requires an internet connection.",
      voiceMac: "Choose Start Dictation from the Edit menu. Your system may use the internet.",
      voiceSystem: "Use your system’s dictation feature. It may require internet access.",
      voiceDenied: "Allow microphone access to dictate in Brújula.",
      voiceUnavailable: "On-device dictation is unavailable for this language or device.",
      voiceEmpty: "No speech detected. Try again.",
      voiceTooLong: "The full dictation won’t fit. Copy the part you want to keep.",
      scoreLabel: "Score",
      guide: "Prompts",
      noteFull: "You’ve reached the 20,000-character limit.",
      noteSaved: "Saved",
      areaNext: "Next area",
      areaPrevious: "Previous area",
      noteAction: "Write a note",
      retrySave:"Retry saving",
      recoveryExport:"Export preserved data (recovery copy)",
      unsavedEdits:" Your latest edits are only in memory. Keep this page open until you save or export them.",
      storedKept:" The last stored data has been kept.",
      reloadStored:"Reload stored data",
      notSaved:"Not saved",
      retryExport:"Retry pending export",
      retryLoad:"Retry loading",
      backupNotReady:"Backup not ready",
      pendingBackup:"The pending backup could not be opened. Retry loading it, or cancel the pending transfer. Saved reflections have not changed.",
      retryBackup:"Retry loading backup",
      recoverySuffix:" (recovery copy)",
      wheel:'My wheel', history:'History', notes:'Notes', settings:'Settings', eyebrow:'A MOMENT FOR YOURSELF',
      heading:'Your life, <br>in perspective.', subtitle:'You don’t need a perfect wheel. Just a moment to listen to how you feel.',
      yourWheel:'YOUR WHEEL OF LIFE', chartTip:'Tap an area or drag a point to adjust its score',
      average:'PERSONAL AVERAGE', focus:'A LITTLE MORE CARE', focusFoot:'A space you can come back to', averageFoot:'Eight areas, your own perspective',
      areas:'Your eight areas', editHint:'From 0 to 10 · tap to edit', save:'Save check-in', local:'Saved on this device. No account needed.',
      savedDraft:'Saved automatically', score:'How do you feel about this area?', low:'Not well at all', high:'Very well',
      checkIn:'saved check-in', navigation:'Main navigation', timeRequired:'Choose a time for your reminder.',
      noteLabel:'Your reflection', notePlaceholder:'Write about what matters to you in this area.', done:'Done', previous:'Previous', next:'Next',
      reflectionPrompts:'Reflection prompts', reflectionActions:'What have you done recently to improve this area of your life?', reflectionPossibilities:'What else could you have tried, or what got in the way?', reflectionNextStep:'What small step would you like to take next?', reflectionOptional:'These questions are optional. Use whichever helps you reflect.',
      saveTitle:'A pause to remember', saveCopy:'Save your eight scores and their notes as a new check-in. You can return to it in your history.',
      titleLabel:'Give it a name (optional)', titlePlaceholder:'For example, the start of a new chapter', defaultTitle:'My check-in', saveConfirm:'Save this moment',
      saved:'Check-in saved', cancel:'Cancel', close:'Close', initial:'My starting point', historyEyebrow:'YOUR PATH, AT YOUR PACE',
      historyHeading:'Every moment counts.', historyCopy:'See how your priorities change. Your history tells your story, without judging it.',
      evolution:'Your progress', metric:'Show', overall:'Overall average', checkIns:'saved check-ins', emptyHistory:'Your check-ins will appear here. Save a moment from My wheel.',
      notesHeading:'Your notes', notesCopy:'Write or dictate in any area. Your notes save as you go and become part of your next check-in.',
      emptyNote:'Add a reflection…', compare:'Compare with', noCompare:'No comparison', snapshot:'Saved check-in', useDraft:'Use as draft',
      useTitle:'Return to this moment', useCopy:'Replace your current draft scores and notes with this check-in. Your history will be kept.',
      useConfirm:'Replace draft', draftRestored:'Check-in copied to draft', delete:'Delete check-in', deleteTitle:'Delete this moment?',
      deleteCopy:'This check-in and its notes will be removed from history. Your draft will stay the same. This cannot be undone.', deleted:'Check-in deleted',
      privacyPolicy:'Privacy policy', language:'Language', privacy:'Your private space', privacyCopy:'Your reflections are saved on this device. Brújula works without accounts, ads or analytics.',
      backup:'Backups',
      import:'Restore backup', version:'Brújula 1.4.1 · A place to return to yourself', exported:'Backup exported',
      transferBusy:'Finish or cancel the current backup operation before starting another.',
      exportFailed:'Could not export the backup. Please try again.', importFailed:'Could not read the backup.', invalidBackup:'This backup is invalid or incompatible with this version.',
      importTitle:'Restore this backup?', importCopy:'This device’s draft, notes and entire history will be replaced with the contents of this backup.', importConfirm:'Restore data', imported:'Backup restored',
      storageError:'Could not save. Keep this screen open and export a backup.', limit:'You have reached 5,000 check-ins. Export a backup before removing one.',
      today:'Today', compareLegend:'Comparison', currentLegend:'This check-in', savedAt:'Saved', unrecorded:'Changes since last check-in', caughtUp:'Matches your latest check-in',
      fatal:'Your data could not be read. It has not been overwritten. Close and reopen Brújula.', webBackup:'This feature is available in the Android app.',
      chartLabel:'Wheel of life. Eight scores from zero to ten.', trendLabel:'Progress across saved check-ins', noteAt:'These notes belong to this check-in.',
      importCount:'Check-ins in this backup', exportOriginal:'Export preserved data',
      unanswered:'Not rated', startHint:'Start with any area. Rate all eight to save a check-in.', completeFirst:'Rate all eight areas before saving a check-in.', partialAverage:'Average of your rated areas',
      reminders:'Reflection reminder', reminderShortcut:'Reminders', reminderIntro:'A little space to come back to yourself. Choose when you would like a notification.', reminderEnabled:'Enable reminder', frequency:'Frequency', daily:'Every day', weekly:'One day of the week', monthly:'One day of the month', atTime:'Time', weekday:'Day of the week', monthDay:'Day of the month',
      monthHint:'If the day does not exist in a month, its last day will be used.', timingHint:'The time is approximate: Android may delay the reminder to save battery. If you force-stop the app, reopen it to resume reminders.',
      reminderApply:'Save reminder', reminderSaved:'Reminder scheduled', reminderDisabled:'Reminder disabled', reminderFailed:'Could not save the reminder. Please try again.', reminderBlocked:'Notifications are blocked. Enable them in Android settings.', androidNotifications:'Notification permissions', reminderNext:'Next planned reminder', reminderOff:'Off', reminderStateOn:'On',
      clearData:'Clear data and start fresh', clearTitle:'Start fresh?', clearCopy:'All scores, notes and check-ins on this device will be deleted. Reminders and update alerts will also be turned off. Export a backup first if you want to keep them. This cannot be undone.', clearConfirm:'Delete my data', cleared:'Your data has been cleared. You can start fresh.',
      weekdays:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
    }
  };
  const icons = {
    microphone: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/>',
    guide: '<path d="M12 6C8 3 5 4 2 4v15c3-1 6-1 10 1 4-2 7-2 10-1V4c-3 0-6-1-10 2Zm0 0v14"/>',
    wheel:'<circle cx="12" cy="12" r="9"/><path d="m12 3 6.4 15.4L3 12l15.4-6.4L12 21 5.6 5.6 21 12 5.6 18.4Z"/>',
    history:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2"/>',
    notes:'<path d="M5 3h10l4 4v14H5ZM14 3v5h5M8 12h8M8 16h6"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-1 3-3 1-3 3v4l3 1 1 3 3 3h4l1-3 3-1 3-3v-4l-3-1-1-3-3-3Z"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4M12 2v2"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    plus:'<path d="M12 5v14M5 12h14"/>', close:'<path d="m6 6 12 12M6 18 18 6"/>',
    health:'<path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 4 1 10 8 15 7-5 12-11 8-15ZM3 11h5l2-3 3 6 2-3h6"/>',
    work:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V3h8v4M3 12q9 5 18 0M12 12v4"/>',
    finances:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="m4 6 12-3v3M16 12h5v4h-5Z"/>',
    family:'<path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7"/>',
    friends:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4M16 4a3 3 0 0 1 0 6M18 13c3 1 3 4 3 8"/>',
    partner:'<path d="M12 21C-4 11 4-2 12 6 20-2 28 11 12 21Z"/>',
    leisure:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"/>',
    growth:'<path d="M12 22V11M12 16C2 17 2 9 3 7c6-1 9 3 9 9ZM12 12c0-8 4-10 9-10 1 6-2 11-9 10Z"/>'
  };
  const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (icons[name] || icons.notes) + '</svg>';
  let state, saveError = '', dirty = false, loaded = false, preserveOriginal = false, activeImport = null, pendingReset = null, rawState = '', tab = 'wheel', metric = 'overall', modalKind = '', opener = null, toastTimer;
  const sheet = $('#sheet');
  let dismissEditor;
  const native = window.BrujulaNative;
  const web = native ? null : window.BrujulaWeb;
  function preferredLocale(previous) {
    if (web) {
      try {
        const saved = localStorage.getItem('brujula-web-locale');
        if (saved === 'en' || saved === 'es') return saved;
      } catch (_) { /* Private browsing can restrict storage. */ }
    }
    return previous || (navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en');
  }
  const errorTranslations = {"The original data is unavailable. Retry loading before exporting.": "Los datos originales no están disponibles. Vuelve a cargarlos antes de exportar.", "Another page changed the stored reflections. Export your unsaved edits, close older pages and reload before editing.": "Otra página ha cambiado las reflexiones guardadas. Exporta los cambios sin guardar, cierra las páginas anteriores y vuelve a cargar antes de editar.", "This page is read-only. Close the other Brújula page, then reload to edit. If exclusive editing is unavailable in this browser, use the native app.": "Esta página es de solo lectura. Cierra la otra página de Brújula y vuelve a cargar para editar. Si este navegador no permite la edición exclusiva, utiliza la aplicación nativa.", "This existing data exceeds the 8 MB backup limit. Export the preserved recovery copy before using confirmed Clear data. Recovery copies may require manual recovery and are not ordinary restorable backups.": "Los datos existentes superan el límite de 8 MB. Exporta la copia de recuperación conservada antes de confirmar el borrado. Las copias de recuperación pueden requerir recuperación manual y no son copias de seguridad restaurables normales.", "This data exceeds the 8 MB backup limit. Export preserved data before starting fresh.": "Los datos superan el límite de 8 MB. Exporta los datos conservados antes de empezar de cero.", "This page cannot safely replace the stored reflections. Export your edits, close other pages and reload.": "Esta página no puede sustituir las reflexiones guardadas con seguridad. Exporta tus cambios, cierra las otras páginas y vuelve a cargar."};
  function localizeError(message) {
    if (Object.hasOwn(errorTranslations, message)) {
      return state.locale === 'es' ? errorTranslations[message] : message;
    }
    const key = Object.keys(strings.en).find(id => strings.en[id] === message || strings.es[id] === message);
    return t(key || 'storageError');
  }
  const t = key => strings[state?.locale || 'es'][key] || key;
  const name = c => c[state.locale];
  const format = n => n === null ? '—' : n.toLocaleString(state.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const scoreText = value => value === null ? '—' : String(value);
  const lowestArea = () => [...C.categories].filter(c => state.draft.scores[c.id] !== null).sort((a,b) => state.draft.scores[a.id] - state.draft.scores[b.id])[0];
  const date = (at, time = false) => new Date(at).toLocaleString(state.locale, time ? { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' } : { day:'numeric', month:'short', year:'numeric' });
  const title = entry => entry.initial ? t('initial') : entry.title || t('defaultTitle');
  const sorted = () => [...state.history].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const latest = () => sorted().at(-1);
  function toast(message) {
    let target = $('#toast');
    if (sheet.open) {
      target = $('.sheet-toast', sheet);
      if (!target) {
        target = document.createElement('div');
        target.className = 'sheet-toast';
        target.setAttribute('role', 'status');
        sheet.append(target);
      }
    }
    $('#toast').classList.remove('show');
    target.textContent = message;
    target.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => target.classList.remove('show'), 4200);
  }
  const privateBackup = window.BrujulaBackup;
  function sendBackup(data, recovery = false) {
    if (native) native.exportBackup(data, recovery);
    else if (web) web.exportBackup(data, recovery);
    else toast(t('webBackup'));
  }
  function exportRecovery() {
    try {
      if (!loaded && !rawState) throw Error('The original data is unavailable. Retry loading before exporting.');
      sendBackup(!loaded || preserveOriginal || !dirty ? rawState : JSON.stringify(state), true);
    } catch (error) { saveError = error.message; updateSaveStatus(); }
  }
  function backupStatus() {
    try {
      if (web?.auto) return web.auto.status();
      if (native?.backupStatus) return JSON.parse(native.backupStatus());
    } catch (_) { return {failed: true}; }
    return {};
  }
  function refreshBackups() {
    const status = backupStatus();
    refreshWebUpdate();
    const settings = $('#settings');
    if (status.failed || status.cleanupFailed) {
      settings.setAttribute('aria-description', t('backupAttention'));
      settings.title = t('backupAttention');
    } else {
      settings.removeAttribute('aria-description');
      settings.removeAttribute('title');
    }
    if (modalKind !== 'settings') return;
    const rows = [];
    if (status.folder) rows.push(status.folder);
    if (status.last) {
      const when = new Date(status.last).toLocaleString(state.locale, {dateStyle:'medium', timeStyle:'short'});
      rows.push(t('autoLast') + ' · ' + when);
    }
    if (status.busy) rows.push(t('autoBusy'));
    else if (status.failed) rows.push(t('autoFailed'));
    else if (status.enabled && !status.last) rows.push(t('autoWaiting'));
    if (status.cleanupFailed) rows.push(t('autoPrune'));
    if (!status.supported && !status.enabled && !status.failed) rows.push(t('autoUnavailable'));
    if (status.enabled && !status.failed) rows.push(t('keyExisting'));
    const label = $('#backup-status');
    label.textContent = rows.join('\n');
    label.hidden = !rows.length;
    label.classList.toggle('danger', !!status.failed || !!status.cleanupFailed);
    const auto = $('#auto-backup');
    auto.hidden = !status.supported && !status.enabled;
    auto.textContent = t(status.enabled ? 'autoRetry' : 'autoEnable');
    auto.disabled = !!status.busy || !!web?.hasConflict;
    auto.onclick = () => {
      if (!status.enabled) return keySetup(true);
      if (web) web.auto.retry(rawState);
      else native.retryAutomaticBackup();
    };
    $('#stop-backup').hidden = !status.enabled;
    $('#stop-backup').onclick = () => confirmAction(t('autoStopTitle'), t('autoStopBody'), t('autoDisable'), async () => {
      try {
        if (web) await web.auto.disable();
        else native.stopAutomaticBackup();
        settings();
      } catch (_) { settings(); toast(t('autoFailed')); }
    });
    $('#export').onclick = async () => {
      if (!status.enabled || status.failed) return keySetup(false);
      try {
        const data = C.serialize(state);
        if (web) sendBackup(await web.auto.encrypt(data));
        else native.exportWithSavedKey(data);
      } catch (_) { toast(t('exportFailed')); }
    };
  }
  window.backupStatusChanged = refreshBackups;
  window.backupFolderSelected = result => {
    if (modalKind !== 'key') return;
    if (result === 'enabled') settings(true);
    else {
      $('#key-continue').disabled = false;
      if (result !== 'cancelled') toast(t('autoFailed'));
    }
  };
  function keySetup(automatic) {
    if (!globalThis.crypto?.subtle) return toast(t('cryptoUnavailable'));
    const recovery = privateBackup.generate();
    openSheet(sheetHead(t('keyTitle')) +
      '<div class="key-setup"><p>' + t(automatic ? 'autoGuide' : 'keySingle') + '</p>' +
      '<code class="recovery-key" dir="ltr" translate="no"></code>' +
      '<button class="secondary" id="key-copy">' + t('keyCopy') + '</button>' +
      '<p>' + t('keyExplain') + '</p><label><input id="key-saved" type="checkbox">' + t('keySaved') + '</label>' +
      '<button class="primary" id="key-continue" disabled>' + t(automatic ? 'autoChoose' : 'encryptedSave') + '</button></div>', 'key');
    bindClose();
    $('.recovery-key').textContent = recovery;
    $('#key-copy').onclick = async event => {
      const button = event.currentTarget;
      try {
        if (native?.copyRecoveryKey) native.copyRecoveryKey(recovery);
        else await navigator.clipboard.writeText(recovery);
        button.textContent = t('keyCopied');
      } catch (_) { toast(t('keySelect')); }
    };
    const next = $('#key-continue');
    $('#key-saved').onchange = event => { next.disabled = !event.target.checked; };
    next.onclick = async () => {
      next.disabled = true;
      try {
        const data = C.serialize(state);
        if (automatic && native) { native.chooseBackupFolder(recovery); return; }
        if (automatic) await web.auto.enable(recovery, data);
        else {
          const content = await privateBackup.seal(data, await privateBackup.writer(recovery));
          if (!next.isConnected) return;
          sendBackup(content);
        }
        if (next.isConnected) settings(true);
      } catch (error) {
        next.disabled = false;
        if (error.name !== 'AbortError') toast(t(automatic ? 'autoFailed' : 'exportFailed'));
      }
    };
  }
  function unlockBackup(file, importId) {
    activeImport = importId;
    openSheet(sheetHead(t('keyUnlock')) + '<form class="key-setup" autocomplete="off"><p>' + t('keyUnlockHelp') + '</p>' +
      '<label for="key-input">' + t('keyLabel') + '</label><input type="password" id="key-input" maxlength="160" ' +
      'autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" required>' +
      '<p id="key-error" role="alert" class="danger" hidden></p>' +
      '<button class="primary" id="key-unlock">' + t('keyUnlock') + '</button></form>', 'unlock');
    bindClose();
    const input = $('#key-input');
    $('form', sheet).onsubmit = async event => {
      event.preventDefault();
      $('#key-unlock').disabled = true;
      try {
        const text = await privateBackup.open(file, input.value);
        if (input.isConnected) prepareImport(JSON.parse(text), importId);
      } catch (_) {
        if (!input.isConnected) return;
        $('#key-unlock').disabled = false;
        $('#key-error').hidden = false;
        $('#key-error').textContent = t('keyError');
        input.focus();
        input.select();
      }
    };
  }
  function refreshWebUpdate() {
    web?.setUpdateAllowed?.(loaded && !sheet.open && !dirty && !saveError && !preserveOriginal &&
      !activeImport && !pendingReset && !web.hasConflict && !backupStatus().busy);
  }
  function updateSaveStatus() {
    refreshWebUpdate();
    let banner = $('#save-status');
    if (!banner) {
      banner = document.createElement('section'); banner.id = 'save-status'; banner.className = 'save-status'; banner.setAttribute('role', 'alert');
      document.body.insertBefore(banner, $('#main'));
    }
    banner.hidden = !saveError;
    if (saveError) {
      banner.innerHTML = '<p></p><button id="retry-save" class="secondary">'+t('retrySave')+'</button><button id="recover-save" class="secondary">'+t('recoveryExport')+'</button>';
      $('p', banner).textContent = localizeError(saveError) + (dirty ? t('unsavedEdits') : t('storedKept')) + ' ' + t('recoveryWarning');
      $('#retry-save').textContent = web?.hasConflict ? t('reloadStored') : t('retrySave');
      $('#retry-save').onclick = () => { if(web?.hasConflict)location.reload();else persist(); };
      $('#recover-save').onclick = () => exportRecovery();
    }
    const saved = $('#note-save');
    if (saved) {
      saved.textContent = dirty ? t('notSaved') : t('noteSaved');
      saved.classList.toggle('danger', dirty);
      const error = $('#note-save-error');
      error.hidden = !dirty;
      error.textContent = dirty ? localizeError(saveError) + t('unsavedEdits') : '';
    }
  }
  function persist(importId = null, resetting = false) {
    try {
      const data = C.serialize(state);
      if (native) {
        const ok = importId ? native.restoreData(data, importId) : native.write(data);
        if (!ok) throw Error(t('storageError'));
      } else if (web) web.writeState(data);
      else localStorage.setItem('brujula-state-v1', data);
      if (!resetting) web?.auto?.schedule(data);
      rawState = data; preserveOriginal = false; saveError = ''; dirty = false; updateSaveStatus(); return true;
    } catch (error) {
      dirty = true; saveError = error.message || t('storageError'); updateSaveStatus();
      if (modalKind !== 'editor') toast(t('storageError'));
      return false;
    }
  }
  function commit(candidate, importId = null, resetting = false) {
    const previous = state, wasDirty = dirty;
    state = candidate;
    if (!persist(importId, resetting)) { state = previous; dirty = wasDirty; updateSaveStatus(); return false; }
    return true;
  }
  window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
  window.addEventListener('brujula-storage-conflict', () => {
    saveError = 'Another page changed the stored reflections. Export your unsaved edits, close older pages and reload before editing.';
    updateSaveStatus();
    refreshBackups();
  });
  function openSheet(html, kind) {
    dismissEditor?.();
    sheet.classList.toggle('area-editor', kind === 'editor');
    if (!sheet.open) opener = document.activeElement;
    modalKind = kind;
    sheet.innerHTML = '<div class="grabber" aria-hidden="true"></div>' + html;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
    // Keep the keyboard closed until the user explicitly chooses a text field.
    const focusTarget = $('[data-close], #done', sheet) || $('button', sheet);
    if (focusTarget) focusTarget.focus({ preventScroll:true });
    updateSaveStatus();
  }
  function closeSheet() {
    dismissEditor?.();
    if (activeImport) { native?.consumeTransfer?.(activeImport); activeImport = null; }
    sheet.close();
    if (modalKind === 'key' || modalKind === 'unlock') sheet.replaceChildren();
    modalKind = '';
    if (opener?.isConnected) opener.focus({ preventScroll:true });
  }
  function sheetHead(text) {
    return '<div class="sheet-head"><h2 id="sheet-title">' + esc(text) + '</h2><button class="icon-button" data-close aria-label="' + esc(t('close')) + '">' + icon('close') + '</button></div>';
  }
  function bindClose() { $('[data-close]', sheet)?.addEventListener('click', closeSheet); }
  function confirmAction(heading, copy, button, action, danger = false) {
    openSheet(sheetHead(heading) + '<p class="confirm-copy">' + esc(copy) + '</p><button class="primary' + (danger ? ' danger-confirm' : '') + '" id="confirm">' + esc(button) + '</button><button class="secondary" id="cancel" style="margin-top:10px">' + esc(t('cancel')) + '</button>', 'confirm');
    bindClose(); $('#cancel', sheet).onclick = closeSheet;
    $('#confirm', sheet).onclick = action;
  }
  function radar(entry, comparison = null, interactive = false) {
    const scoreMap = entry.scores;
    const points = C.points(scoreMap);
    const polygon = p => p.map(pt => pt.x.toFixed(2) + ',' + pt.y.toFixed(2)).join(' ');
    let content = '<svg class="radar" viewBox="0 0 360 337" role="group" aria-label="' + esc(t('chartLabel')) + '">';
    for (let level = 2; level <= 10; level += 2) {
      const scores = Object.fromEntries(C.categories.map(c => [c.id, level]));
      content += '<polygon points="' + polygon(C.points(scores)) + '" fill="none" stroke="#e0e6da" stroke-width="1"/>';
      content += '<text x="185" y="' + (168 - 113 * level / 10 + 3) + '" style="font-size:7px;fill:#a1aa9a">' + level + '</text>';
    }
    C.points(Object.fromEntries(C.categories.map(c => [c.id,10]))).forEach(pt => {
      content += '<path d="M180 168L' + pt.x + ' ' + pt.y + '" stroke="#e5e9e0" stroke-width="1"/>';
    });
    if (comparison) content += '<polygon class="comparison-shape" points="' + polygon(C.points(comparison.scores)) + '" fill="#c9a58a18" stroke="#c9a58a" stroke-width="1.8" stroke-dasharray="4 4"/>';
    content += '<polygon class="current-shape" points="' + polygon(points) + '" fill="#50846828" stroke="#427f69" stroke-width="2" stroke-linejoin="round"/>';
    C.categories.forEach((c, index) => {
      const pt = points[index];
      const angle = -Math.PI / 2 + index * Math.PI / 4;
      const x = 180 + Math.cos(angle) * 145;
      const y = 168 + Math.sin(angle) * 145;
      const anchor = index === 2 ? 'middle' : index === 6 ? 'middle' : 'middle';
      const attrs = interactive ? ' role="button" tabindex="0" data-area="' + c.id + '" aria-label="' + esc(name(c) + ', ' + (scoreMap[c.id] === null ? t('unanswered') : scoreMap[c.id] + '/10')) + '"' : '';
      content += '<g class="label"' + attrs + '><rect x="' + (x - 40) + '" y="' + (y - 15) + '" width="80" height="37" rx="10" fill="transparent"/><text text-anchor="' + anchor + '" x="' + x + '" y="' + (y - 1) + '">' + esc(name(c)) + '</text><text class="label-score" data-score-label="' + c.id + '" text-anchor="middle" x="' + x + '" y="' + (y + 14) + '" style="font-weight:700;fill:' + c.color + '">' + scoreText(scoreMap[c.id]) + '</text></g>';
      content += '<g class="' + (interactive ? 'handle' : '') + '" data-point="' + c.id + '" style="visibility:' + (scoreMap[c.id] === null ? 'hidden' : 'visible') + '" transform="translate(' + pt.x + ' ' + pt.y + ')"><circle r="14" fill="transparent"/><circle r="4.2" fill="' + c.color + '" stroke="#fffefa" stroke-width="2"/></g>';
    });
    return content + '</svg>';
  }
  function areaSymbol(c) { return '<span class="area-symbol" style="color:' + c.color + ';background:' + c.color + '14">' + icon(c.id) + '</span>'; }
  function renderNav() {
    $('#navigation').innerHTML = ['wheel','history','notes'].map(key => '<button data-tab="' + key + '" class="' + (tab === key ? 'active' : '') + '"' + (tab === key ? ' aria-current="page"' : '') + '>' + icon(key) + '<span>' + t(key) + '</span></button>').join('');
    $('#navigation').querySelectorAll('button').forEach(btn => btn.onclick = () => changeTab(btn.dataset.tab));
  }
  function changeTab(next) { tab = next; render(); window.scrollTo(0, 0); }
  function applyLanguage() {
    document.documentElement.lang = state.locale;
    window.dispatchEvent(new CustomEvent('brujula-locale', {detail: state.locale}));
    $('#settings').setAttribute('aria-label', t('settings'));
    $('#navigation').setAttribute('aria-label', t('navigation'));
    $('#reminder-shortcut')?.setAttribute('aria-label', t('reminders'));
  }
  function render() {
    applyLanguage();
    renderReminderShortcut();
    refreshBackups();
    $('#main').className = tab + '-view';
    renderNav();
    if (tab === 'history') renderHistory();
    else if (tab === 'notes') renderNotes();
    else renderWheel();
  }
  function renderWheel() {
    const lowest = lowestArea();
    const last = latest();
    const changed = !last || JSON.stringify(last.scores) !== JSON.stringify(state.draft.scores) || JSON.stringify(last.notes) !== JSON.stringify(state.draft.notes);
    $('#main').innerHTML = '<section class="hero"><div class="hero-date">' + esc(date(Date.now())) + '</div><div class="eyebrow">' + t('eyebrow') + '</div><h1>' + t('heading') + '</h1><p class="subtitle">' + t('subtitle') + '</p></section>' +
      '<section class="panel chart-panel"><div class="chart-heading"><span class="small-caps">' + t('yourWheel') + '</span></div>' + radar(state.draft,null,true) + '<p class="chart-tip">' + t('chartTip') + '</p></section>' +
      '<div class="stats"><div class="stat"><div class="small-caps">' + t('average') + '</div><div class="stat-value" id="average">' + format(C.average(state.draft.scores)) + '<small>/ 10</small></div><div class="stat-foot">' + t(C.complete(state.draft) ? 'averageFoot' : 'partialAverage') + '</div></div><div class="stat warm"><div class="small-caps">' + t('focus') + '</div><div class="stat-value word" id="focus">' + (lowest ? esc(name(lowest)) : '—') + '</div><div class="stat-foot">' + t('focusFoot') + '</div></div></div>' +
      '<div class="section-head"><h2>' + t('areas') + '</h2><small>' + t('editHint') + '</small></div><div class="area-list">' + C.categories.map(c => '<button class="area-row" data-edit="' + c.id + '">' + areaSymbol(c) + '<div class="area-info"><div class="area-name">' + esc(name(c)) + '</div><div class="mini-bar"><i data-bar="' + c.id + '" style="width:' + (state.draft.scores[c.id] * 10) + '%;background:' + c.color + '"></i></div><div class="area-sub">' + esc(notePreview(state.draft.notes[c.id]) || t('emptyNote')) + '</div></div><span class="score" data-row-score="' + c.id + '">' + scoreText(state.draft.scores[c.id]) + '</span><span class="chevron" aria-hidden="true">›</span></button>').join('') + '</div>' +
      '<button id="save-check-in" class="primary save-main">' + icon('plus') + t('save') + '</button><p class="quiet-line" id="draft-status">' + t(!lowest ? 'startHint' : changed ? 'unrecorded' : 'caughtUp') + '</p><p class="quiet-line">' + icon('lock') + t('local') + '</p>';
    $('#main').querySelectorAll('[data-edit]').forEach(btn => btn.onclick = () => editArea(btn.dataset.edit));
    bindRadar(); $('#save-check-in').onclick = saveDialog;
  }
  function refreshScores() {
    const pts = C.points(state.draft.scores);
    const svg = $('#main .radar');
    if (!svg) return;
    $('.current-shape',svg).setAttribute('points',pts.map(p => p.x + ',' + p.y).join(' '));
    C.categories.forEach((c,i) => {
      $('[data-point="'+c.id+'"]',svg).setAttribute('transform','translate('+pts[i].x+' '+pts[i].y+')');
      $('[data-point="'+c.id+'"]',svg).style.visibility=state.draft.scores[c.id] === null ? 'hidden' : 'visible';
      $('[data-score-label="'+c.id+'"]',svg).textContent=scoreText(state.draft.scores[c.id]);
      $('[data-area="'+c.id+'"]',svg).setAttribute('aria-label',name(c)+', '+(state.draft.scores[c.id] === null ? t('unanswered') : state.draft.scores[c.id]+'/10'));
      $('[data-row-score="'+c.id+'"]').textContent=scoreText(state.draft.scores[c.id]);
      $('[data-bar="'+c.id+'"]').style.width=(state.draft.scores[c.id]*10)+'%';
    });
    $('#average').innerHTML=format(C.average(state.draft.scores))+'<small>/ 10</small>';
    $('#focus').textContent=lowestArea() ? name(lowestArea()) : '—';
    $('#draft-status').textContent=t('unrecorded');
  }
  function bindRadar() {
    const svg = $('#main .radar');
    svg.querySelectorAll('[data-area]').forEach(label => {
      label.onclick=()=>editArea(label.dataset.area);
      label.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();editArea(label.dataset.area);}};
    });
    svg.querySelectorAll('.handle').forEach(handle => {
      let dragging=false,moved=false,startX=0,startY=0;
      handle.onpointerdown=e=>{dragging=true;moved=false;startX=e.clientX;startY=e.clientY;handle.setPointerCapture(e.pointerId);e.preventDefault();};
      handle.onpointermove=e=>{
        if(!dragging)return;
        if(Math.hypot(e.clientX-startX,e.clientY-startY)<4&&!moved)return;
        moved=true;
        const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
        const local=p.matrixTransform(svg.getScreenCTM().inverse());
        const index=C.categories.findIndex(c=>c.id===handle.dataset.point);
        const angle=-Math.PI/2+index*Math.PI/4;
        const projection=(local.x-180)*Math.cos(angle)+(local.y-168)*Math.sin(angle);
        const value=Math.max(0,Math.min(10,Math.round(projection/113*10)));
        if(value!==state.draft.scores[handle.dataset.point]){state.draft.scores[handle.dataset.point]=value;persist();refreshScores();}
      };
      handle.onpointerup=()=>{if(!dragging)return;dragging=false;if(!moved)editArea(handle.dataset.point);};
      handle.onpointercancel=()=>{dragging=false;};
    });
  }
  function editArea(key, startWriting = false) {
    const index = C.categories.findIndex(area => area.id === key);
    const area = C.categories[index];
    const label = esc(name(area));
    const questions = ['reflectionActions', 'reflectionPossibilities', 'reflectionNextStep'];
    openSheet(`
      <div class="editor-body">
        <header class="editor-head">
          ${areaSymbol(area)}
          <h2 id="sheet-title">${label}</h2>
          <button id="previous-area" class="icon-button" aria-label="${t('areaPrevious')}">‹</button>
          <button id="next-area" class="icon-button" aria-label="${t('areaNext')}">›</button>
          <button id="done">${t('done')}</button>
        </header>
        <details id="score-panel" ${startWriting ? '' : 'open'}>
          <summary>${t('scoreLabel')} <strong id="edit-score"></strong><span> / 10</span></summary>
          <div class="rating">
            <label for="score-slider">${t('score')}</label>
            <div class="stepper">
              <button id="minus" aria-label="${label} −1">−</button>
              <input id="score-slider" type="range" min="0" max="10" step="1" aria-label="${label}">
              <button id="plus" aria-label="${label} +1">+</button>
            </div>
            <div class="range-labels"><span>0 · ${t('low')}</span><span>10 · ${t('high')}</span></div>
          </div>
        </details>
        <div class="note-tools">
          <label for="area-note">${t('noteLabel')}</label>
          <button id="toggle-prompts" aria-expanded="false" aria-controls="prompts" aria-label="${t('reflectionPrompts')}">
            ${icon('guide')}<span>${t('guide')}</span>
          </button>
          <button id="dictate" aria-pressed="false">${icon('microphone')}<span>${t('dictate')}</span></button>
        </div>
        <section id="prompts" class="reflection-prompts" aria-label="${t('reflectionPrompts')}" hidden>
          <ol>${questions.map(key => '<li>' + t(key) + '</li>').join('')}</ol>
        </section>
        <p id="voice-status" role="status" hidden></p>
        <textarea id="area-note" maxlength="${C.maximumNoteLength}" lang="${state.locale}"
          placeholder="${esc(t('notePlaceholder'))}" aria-describedby="char-count note-save-error"></textarea>
        <p id="note-save-error" role="alert" hidden></p>
        <div class="note-hint">
          <span class="sheet-toast" role="status"></span>
          <span id="note-save"></span><span id="char-count"></span>
        </div>
      </div>`, 'editor');

    const note = $('#area-note');
    const scorePanel = $('#score-panel');
    const slider = $('#score-slider');
    const guide = $('#toggle-prompts');
    const prompts = $('#prompts');
    function showPrompts(visible) {
      prompts.hidden = !visible;
      guide.setAttribute('aria-expanded', String(visible));
      if (visible) scorePanel.open = false;
    }
    function showScore() {
      const value = state.draft.scores[key];
      $('#edit-score').textContent = scoreText(value);
      slider.value = value ?? 5;
      slider.setAttribute('aria-valuetext', value === null ? t('unanswered') : String(value));
      $('#minus').disabled = value === 0;
      $('#plus').disabled = value === 10;
    }
    function changeScore(value) {
      state.draft.scores[key] = Math.max(0, Math.min(10, value));
      persist();
      showScore();
      if (tab === 'wheel') refreshScores();
    }
    slider.oninput = () => changeScore(slider.valueAsNumber);
    $('#minus').onclick = () => changeScore(state.draft.scores[key] === null ? 5 : state.draft.scores[key] - 1);
    $('#plus').onclick = () => changeScore(state.draft.scores[key] === null ? 5 : state.draft.scores[key] + 1);
    showScore();

    note.value = state.draft.notes[key];
    const count = $('#char-count');
    const number = new Intl.NumberFormat(state.locale);
    function countCharacters() {
      count.textContent = number.format(note.value.length) + ' / ' + number.format(C.maximumNoteLength);
      count.classList.toggle('danger', note.value.length === C.maximumNoteLength);
    }
    countCharacters();
    let editStart, editEnd;
    note.oninput = () => {
      // Some mobile keyboards bypass maxlength while composing a word.
      if (note.value.length > C.maximumNoteLength) {
        note.value = state.draft.notes[key];
        note.setSelectionRange(editStart ?? note.value.length, editEnd ?? note.value.length);
        toast(t('noteFull'));
        return;
      }
      $('.sheet-toast', sheet).classList.remove('show');
      state.draft.notes[key] = note.value;
      persist();
      countCharacters();
    };
    note.addEventListener('paste', event => {
      const pasted = event.clipboardData?.getData('text/plain').replace(/\r\n?/g, '\n');
      if (pasted && note.value.length - (note.selectionEnd - note.selectionStart) + pasted.length > C.maximumNoteLength) {
        event.preventDefault();
        toast(t('notePasteTooLong'));
      }
    });
    note.addEventListener('beforeinput', event => {
      editStart = note.selectionStart;
      editEnd = note.selectionEnd;
      if (event.inputType?.startsWith('insert') && !event.isComposing && event.cancelable &&
          note.value.length - (editEnd - editStart) + (event.data?.length || 1) > C.maximumNoteLength) {
        event.preventDefault();
        toast(t('noteFull'));
      }
    });
    note.onfocus = () => {
      scorePanel.open = false;
      if (innerHeight < 600) showPrompts(false);
    };
    guide.onclick = () => showPrompts(prompts.hidden);
    scorePanel.ontoggle = () => { if (scorePanel.open) showPrompts(false); };
    $('#done').onclick = closeSheet;
    $('#previous-area').onclick = () => editArea(C.categories[(index + C.categories.length - 1) % C.categories.length].id, startWriting);
    $('#next-area').onclick = () => editArea(C.categories[(index + 1) % C.categories.length].id, startWriting);

    const disposeVoice = window.bindDictation(note, $('#dictate'), $('#voice-status'), state.locale, t);
    const viewport = window.visualViewport;
    function fitEditor() {
      sheet.style.setProperty('--editor-height', (viewport?.height ?? innerHeight) + 'px');
      sheet.style.setProperty('--editor-top', (viewport?.offsetTop ?? 0) + 'px');
    }
    fitEditor();
    viewport?.addEventListener('resize', fitEditor);
    viewport?.addEventListener('scroll', fitEditor);
    dismissEditor = () => {
      disposeVoice();
      viewport?.removeEventListener('resize', fitEditor);
      viewport?.removeEventListener('scroll', fitEditor);
      dismissEditor = null;
    };
    if (startWriting) {
      note.focus({preventScroll: true});
      note.setSelectionRange(note.value.length, note.value.length);
      note.scrollTop = note.scrollHeight;
    }
  }
  function saveDialog() {
    if(!C.complete(state.draft)){toast(t('completeFirst'));return;}
    if(state.history.length>=5000){toast(t('limit'));return;}
    openSheet(sheetHead(t('saveTitle'))+'<p class="confirm-copy">'+t('saveCopy')+'</p><label class="field-label" for="check-in-title">'+t('titleLabel')+'</label><input type="text" id="check-in-title" maxlength="80" placeholder="'+esc(t('titlePlaceholder'))+'"><div class="stats"><div class="stat"><div class="small-caps">'+t('average')+'</div><div class="stat-value">'+format(C.average(state.draft.scores))+'<small>/ 10</small></div></div><div class="stat warm"><div class="small-caps">'+t('today')+'</div><div class="stat-foot" style="margin-top:17px">'+esc(date(Date.now()))+'</div></div></div><button id="confirm-save" class="primary">'+t('saveConfirm')+'</button>','save');
    bindClose();
    $('#confirm-save').onclick=()=>{
      const candidate=C.clone(state);candidate.history.push(C.snapshot(state,$('#check-in-title').value));
      if(commit(candidate)){closeSheet();render();toast(t('saved'));}
    };
  }
  function trend() {
    const entries=sorted();
    if(!entries.length)return '';
    const value=e=>metric==='overall'?C.average(e.scores):e.scores[metric];
    const width=300,height=135,top=13,bottom=105;
    const coords=entries.map((e,i)=>({x:entries.length===1?150:22+i/(entries.length-1)*256,y:bottom-value(e)/10*(bottom-top)}));
    let svg='<svg class="trend-svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+esc(t('trendLabel'))+'">';
    [0,5,10].forEach(v=>{const y=bottom-v/10*(bottom-top);svg+='<path d="M22 '+y+'H280" stroke="#e2e7dc" stroke-dasharray="3 4"/><text x="5" y="'+(y+3)+'" class="trend-label">'+v+'</text>';});
    if(coords.length>1)svg+='<polyline points="'+coords.map(p=>p.x+','+p.y).join(' ')+'" fill="none" stroke="#427f69" stroke-width="2"/>';
    coords.forEach((p,i)=>{svg+='<circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="#427f69"><title>'+esc(date(entries[i].at)+' · '+format(value(entries[i])))+'</title></circle>';});
    svg+='<text x="22" y="128" class="trend-label">'+esc(date(entries[0].at))+'</text>';
    if(entries.length>1)svg+='<text x="278" text-anchor="end" y="128" class="trend-label">'+esc(date(entries.at(-1).at))+'</text>';
    return svg+'</svg>';
  }
  function renderHistory() {
    const entries=sorted().reverse();
    $('#main').innerHTML='<div class="eyebrow">'+t('historyEyebrow')+'</div><h1>'+t('historyHeading')+'</h1><p class="subtitle">'+t('historyCopy')+'</p>'+
      (entries.length?'<section class="panel"><h2>'+t('evolution')+'</h2><div class="filter-row"><label for="trend-metric">'+t('metric')+'</label><select id="trend-metric"><option value="overall">'+t('overall')+'</option>'+C.categories.map(c=>'<option value="'+c.id+'">'+esc(name(c))+'</option>').join('')+'</select></div><div id="trend">'+trend()+'</div></section>':'')+
      '<div class="section-head"><h2>'+t('history')+'</h2><small>'+entries.length.toLocaleString(state.locale)+' '+t(entries.length === 1 ? 'checkIn' : 'checkIns')+'</small></div>'+
      (entries.length?entries.map(e=>'<article class="history-card"><button class="history-open" data-entry="'+esc(e.id)+'"><div class="history-date">'+esc(date(e.at,true))+'</div><h3>'+esc(title(e))+'</h3><span class="history-average">'+format(C.average(e.scores))+'</span><div class="history-bars" aria-hidden="true">'+C.categories.map(c=>'<i style="height:'+Math.max(4,e.scores[c.id]*3.5)+'px;background:'+c.color+'"></i>').join('')+'</div></button></article>').join(''):'<div class="panel empty-state">'+t('emptyHistory')+'</div>');
    const select=$('#trend-metric');if(select){select.value=metric;select.onchange=()=>{metric=select.value;$('#trend').innerHTML=trend();};}
    $('#main').querySelectorAll('[data-entry]').forEach(b=>b.onclick=()=>showEntry(b.dataset.entry));
  }
  function showEntry(id,compareId='') {
    const entry=state.history.find(e=>e.id===id);if(!entry)return;
    const other=state.history.find(e=>e.id===compareId);
    openSheet(sheetHead(title(entry))+'<div class="hero-date">'+esc(date(entry.at,true))+'</div><div class="filter-row"><label for="comparison">'+t('compare')+'</label><select id="comparison"><option value="">'+t('noCompare')+'</option>'+sorted().reverse().filter(e=>e.id!==id).map(e=>'<option value="'+esc(e.id)+'">'+esc(title(e)+' · '+date(e.at,true))+'</option>').join('')+'</select></div>'+radar(entry,other)+(other?'<div class="legend"><span>'+t('currentLegend')+'</span><span class="old">'+t('compareLegend')+'</span></div>':'')+'<p class="quiet-line">'+t('average')+' · '+format(C.average(entry.scores))+' / 10</p><p class="confirm-copy">'+t('noteAt')+'</p>'+C.categories.map(c=>{
      const delta=other?entry.scores[c.id]-other.scores[c.id]:null;
      return '<div class="detail-row"><span>'+esc(name(c))+'</span><strong>'+entry.scores[c.id]+'<span class="delta">/ 10'+(delta!==null?' · '+(delta>0?'+':'')+delta:'')+'</span></strong></div>'+(entry.notes[c.id]?'<p class="detail-note">'+esc(entry.notes[c.id])+'</p>':'');
    }).join('')+'<button class="primary" id="use-entry" style="margin-top:22px">'+t('useDraft')+'</button><button class="secondary danger" id="delete-entry" style="margin-top:10px">'+t('delete')+'</button>','entry');
    bindClose();$('#comparison').value=compareId;$('#comparison').onchange=e=>showEntry(id,e.target.value);
    $('#use-entry').onclick=()=>confirmAction(t('useTitle'),t('useCopy'),t('useConfirm'),()=>{
      const candidate=C.clone(state);candidate.draft=C.clone({scores:entry.scores,notes:entry.notes});
      if(commit(candidate)){closeSheet();changeTab('wheel');toast(t('draftRestored'));}
    });
    $('#delete-entry').onclick=()=>confirmAction(t('deleteTitle'),t('deleteCopy'),t('delete'),()=>{
      const candidate=C.clone(state);candidate.history=candidate.history.filter(e=>e.id!==id);
      if(commit(candidate)){closeSheet();render();toast(t('deleted'));}
    },true);
  }
  function notePreview(text) {
    if (text.length <= 160) return text;
    return text.slice(0, 160).replace(/[\uD800-\uDBFF]$/, '').trimEnd() + '…';
  }
  function renderNotes() {
    const cards = C.categories.map(c => {
      const preview = notePreview(state.draft.notes[c.id]);
      const score = state.draft.scores[c.id];
      const label = [name(c), score === null ? t('unanswered') : score + ' / 10', preview || t('noteAction')].join(', ');
      return '<button class="panel note-card" data-note="' + c.id + '" aria-label="' + esc(label) + '">' +
        '<div class="note-card-title">' + areaSymbol(c) + '<strong>' + esc(name(c)) + '</strong>' +
        '<span>' + scoreText(score) + '</span></div><p class="' + (preview ? '' : 'empty') + '">' +
        esc(preview || t('emptyNote')) + '</p></button>';
    });
    $('#main').innerHTML = '<h1>' + t('notesHeading') + '</h1><p class="subtitle">' + t('notesCopy') + '</p>' +
      cards.join('') + '<p class="quiet-line">' + icon('lock') + t('local') + '</p>';
    $('#main').querySelectorAll('[data-note]').forEach(btn => btn.onclick = () => editArea(btn.dataset.note, true));
  }
  function refreshUpdates(failed = false) {
    const toggle = $('#updates-enabled');
    if (!toggle) return;
    const status = JSON.parse(native.readUpdates());
    toggle.checked = !!status.enabled;
    toggle.disabled = false;
    const blocked = !status.canNotify && (failed || status.enabled || !$('#updates-settings').hidden);
    const message = $('#updates-status');
    message.hidden = !blocked && !failed && (!status.enabled || status.scheduled);
    message.textContent = message.hidden ? '' : t(blocked ? 'reminderBlocked' : 'updatesFailed');
    $('#updates-settings').hidden = !blocked;
  }
  window.updateAlertsResult = ok => refreshUpdates(!ok);
  function settings(showBackup = false) {
    const languageOptions = '<section class="settings-section"><h3 id="language-label">'+t('language')+'</h3>' +
      '<div class="language-options" role="group" aria-labelledby="language-label">' +
      '<button data-lang="es" lang="es" aria-pressed="'+(state.locale === 'es')+'">Español</button>' +
      '<button data-lang="en" lang="en" aria-pressed="'+(state.locale === 'en')+'">English</button></div></section>';
    const backupOptions = '<section class="settings-section" id="backup-options"><h3>' + t('backup') + '</h3>' +
      '<p>' + t('backupInfo') + '</p><p id="backup-status" role="status" hidden></p>' +
      '<button class="secondary" id="auto-backup"></button>' +
      '<button class="secondary" id="export">' + t('encryptedSave') + '</button>' +
      '<button class="secondary" id="import">' + t('import') + '</button>' +
      '<button class="secondary" id="stop-backup" hidden>' + t('autoDisable') + '</button></section>';
    const updateOptions = native?.readUpdates ? '<section class="settings-section settings-updates">' +
      '<label class="switch-row" for="updates-enabled"><span>' + t('updatesLabel') + '</span>' +
      '<input type="checkbox" id="updates-enabled" role="switch" aria-describedby="updates-info"></label>' +
      '<p id="updates-info">' + t('updatesInfo') + '</p><p id="updates-status" role="status" hidden></p>' +
      '<button class="secondary" id="updates-settings" hidden>' + t('androidNotifications') + '</button></section>' : '';
    const privacyOptions = '<section class="settings-section"><h3>' + t('privacy') + '</h3>' +
      '<p>' + esc(web?.privacySummary?.[state.locale] ?? t('privacyCopy')) + '</p>' +
      '<button class="secondary" id="privacy-policy">' + t('privacyPolicy') + '</button></section>';
    openSheet(sheetHead(t('settings')) + languageOptions + backupOptions + updateOptions + privacyOptions +
      '<p class="quiet-line">' + esc(t('version')) + '</p>', 'settings');
    bindClose();
    if (updateOptions) {
      refreshUpdates();
      $('#updates-enabled').onchange = event => {
        event.target.disabled = true;
        native.configureUpdates(event.target.checked, state.locale);
      };
      $('#updates-settings').onclick = () => native.notificationSettings();
    }
    $('#privacy-policy').onclick=()=>{
      const policy=window.BrujulaPrivacy[state.locale];
      openSheet(sheetHead(policy.title)+'<p class="section-copy">'+esc(policy.updated)+'</p>'+policy.sections.map(([heading,body])=>'<section class="settings-section"><h3>'+esc(heading)+'</h3><p>'+esc(body)+'</p></section>').join(''),'privacy');
      bindClose();
    };
    sheet.querySelectorAll('[data-lang]').forEach(btn=>btn.onclick=()=>{
      const candidate=C.clone(state);candidate.locale=btn.dataset.lang;
      if(commit(candidate)){if(web){try{localStorage.setItem('brujula-web-locale',state.locale);}catch(_){}}if(native?.updateReminderLocale)native.updateReminderLocale(state.locale);render();settings();}
    });
    refreshBackups();
    $('#import').onclick=()=>{if(native)native.importBackup();else if(web)web.importBackup();else toast(t('webBackup'));};
    if(!web){
      const extra=document.createElement('section');extra.className='settings-section';
      extra.classList.add('settings-reminders');
      extra.innerHTML='<h3>'+t('reminderShortcut')+'</h3><p>'+t('reminderIntro')+'</p><button class="reminder-entry" id="reminder-settings">'+icon('bell')+'<span>'+t('reminders')+'</span><span aria-hidden="true">›</span></button>';
      sheet.insertBefore(extra, $('#backup-options').nextSibling);
      $('#reminder-settings').onclick=reminderDialog;
    }
    const reset=document.createElement('section');reset.className='settings-section';
    reset.innerHTML='<button class="secondary danger" id="clear-data">'+t('clearData')+'</button>';
    sheet.insertBefore(reset,sheet.lastElementChild);
    if (showBackup === true) $('#backup-options').scrollIntoView({block: 'start'});
    $('#clear-data').onclick=()=>confirmAction(t('clearTitle'),(web?.clearCopy?.[state.locale] ?? t('clearCopy'))+' '+t('clearExternal'),t('clearConfirm'),()=>{
      const candidate=C.initial();candidate.locale=state.locale;
      if (native) {
        if (!native.resetData) { toast(t('storageError')); return; }
        pendingReset = candidate; $('#confirm').disabled = true;
        native.resetData(C.serialize(candidate));
      } else if (commit(candidate, null, true)) {
        const stopping = web?.auto?.disable();
        closeSheet(); changeTab('wheel'); toast(t('cleared'));
        stopping?.catch(() => toast(t('autoFailed')));
      }
    },true);
  }
  function readReminder() {
    try { if(native?.readReminders)return JSON.parse(native.readReminders()); } catch(_) { }
    return {enabled:false,frequency:'daily',hour:20,minute:0,weekday:1,monthDay:1,canNotify:true,nextAt:0,locale:state.locale};
  }
  function renderReminderShortcut() {
    if(web)return;
    const config=readReminder(),button=$('#reminder-shortcut');
    const status=config.enabled?(!config.canNotify?'blocked':config.registered===false?'failed':'on'):'off';
    button.dataset.status=status;
    button.classList.toggle('is-active',status==='on');
    button.classList.toggle('is-blocked',status==='blocked');
    const label=t('reminders')+': '+t(status==='on'?'reminderStateOn':status==='blocked'?'reminderBlocked':status==='failed'?'reminderFailed':'reminderOff');
    button.setAttribute('aria-label',label);button.title=label;
    button.innerHTML='<span class="bell-mark" aria-hidden="true">'+icon('bell')+'<span class="reminder-dot"></span></span><span class="shortcut-label">'+t('reminderShortcut')+'</span>';
  }
  function reminderDialog() {
    const config=readReminder();
    openSheet(sheetHead(t('reminders'))+'<p class="confirm-copy">'+t('reminderIntro')+'</p><label class="switch-row" for="reminder-enabled"><span>'+t('reminderEnabled')+'</span><input type="checkbox" id="reminder-enabled" role="switch" '+(config.enabled?'checked':'')+'></label><p id="reminder-status" class="reminder-status"></p><div id="reminder-fields"><label class="field-label" for="reminder-frequency">'+t('frequency')+'</label><select id="reminder-frequency">'+['daily','weekly','monthly'].map(f=>'<option value="'+f+'">'+t(f)+'</option>').join('')+'</select><div id="weekday-field"><label class="field-label" for="reminder-weekday">'+t('weekday')+'</label><select id="reminder-weekday">'+t('weekdays').map((day,i)=>'<option value="'+(i+1)+'">'+day+'</option>').join('')+'</select></div><div id="monthday-field"><label class="field-label" for="reminder-monthday">'+t('monthDay')+'</label><select id="reminder-monthday">'+Array.from({length:31},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join('')+'</select><p class="help-copy">'+t('monthHint')+'</p></div><label class="field-label" for="reminder-time">'+t('atTime')+'</label><input type="time" id="reminder-time" required><p class="help-copy">'+t('timingHint')+'</p></div><p class="help-copy" id="notification-warning" role="status"></p><button class="secondary" id="android-notifications">'+t('androidNotifications')+'</button><button class="primary" id="save-reminder" style="margin-top:20px">'+t('reminderApply')+'</button>','reminder');
    bindClose();
    $('#reminder-frequency').value=config.frequency;$('#reminder-weekday').value=config.weekday;$('#reminder-monthday').value=config.monthDay;
    $('#reminder-time').value=String(config.hour).padStart(2,'0')+':'+String(config.minute).padStart(2,'0');
    function fields() {
      const enabled=$('#reminder-enabled').checked,f=$('#reminder-frequency').value;
      $('#reminder-fields').hidden=!enabled;$('#weekday-field').hidden=f!=='weekly';$('#monthday-field').hidden=f!=='monthly';
      $('#reminder-status').textContent=!config.canNotify&&config.enabled?t('reminderBlocked'):enabled?t('reminderStateOn'):t('reminderOff');
      if(config.enabled&&config.canNotify&&config.nextAt)$('#reminder-status').textContent+=' · '+t('reminderNext')+': '+date(config.nextAt,true);
      $('#notification-warning').textContent=!config.canNotify?t('reminderBlocked'):config.registered===false&&config.enabled?t('reminderFailed'):'';
    }
    fields();$('#reminder-enabled').onchange=fields;$('#reminder-frequency').onchange=fields;
    $('#android-notifications').hidden=config.canNotify;
    $('#android-notifications').onclick=()=>{if(native?.notificationSettings)native.notificationSettings();else toast(t('webBackup'));};
    $('#save-reminder').onclick=()=>{
      if(!native?.configureReminder){toast(t('webBackup'));return;}
      const enabled=$('#reminder-enabled').checked,input=$('#reminder-time');
      if (enabled && !input.validity.valid) {
        $('#notification-warning').textContent = t('timeRequired');
        input.focus();
        return;
      }
      const [hour,minute]=(input.value||'20:00').split(':').map(Number);
      $('#save-reminder').disabled=true;
      native.configureReminder(JSON.stringify({enabled,frequency:$('#reminder-frequency').value,hour,minute,weekday:Number($('#reminder-weekday').value),monthDay:Number($('#reminder-monthday').value),locale:state.locale}));
    };
  }
  window.reminderResult=result=>{
    renderReminderShortcut();
    if(modalKind==='reminder'){reminderDialog();}
    toast(t(result.key));
  };
  window.reminderRefresh=()=>{renderReminderShortcut();if(modalKind==='reminder')reminderDialog();if(modalKind==='settings')refreshUpdates();};
  window.nativeNotice=key=>{
    toast(t(key));
    if(key==='exportFailed' && native?.retryExport){saveError=t(key);updateSaveStatus();const retry=document.createElement('button');retry.className='secondary';retry.textContent=t('retryExport');retry.onclick=()=>native.retryExport();$('#save-status').append(retry);}
  };
  window.resetResult=result=>{
    if(result.ok && pendingReset){state=pendingReset;rawState=JSON.stringify(state);loaded=true;preserveOriginal=false;dirty=false;saveError='';pendingReset=null;$('#settings').disabled=false;if(!web)$('#reminder-shortcut').disabled=false;closeSheet();changeTab('wheel');updateSaveStatus();toast(t('cleared'));}
    else {pendingReset=null;if($('#confirm'))$('#confirm').disabled=false;toast(t('storageError'));}
  };
  function prepareImport(file, importId) {
    const candidate = C.migrate(file);
    C.serialize(candidate);
    candidate.locale = state.locale;
    activeImport = importId;
    confirmAction(t('importTitle'), t('importCopy') + ' ' + t('importCount') + ' · ' + candidate.history.length, t('importConfirm'), () => {
      if (commit(candidate, importId)) {
        loaded = true;
        activeImport = null;
        closeSheet();
        $('#settings').disabled = false;
        if (!web) $('#reminder-shortcut').disabled = false;
        render();
        toast(t('imported'));
      }
    });
  }
  window.restoreBackup = (text, importId = null) => {
    if (importId && activeImport === importId && sheet.open) return true;
    try {
      const length = C.byteLength(text);
      if (length > privateBackup.maximumFileBytes) throw Error('Backup too large');
      const file = JSON.parse(text);
      if (file?.format === privateBackup.format && typeof file.payload === 'string') unlockBackup(file, importId);
      else if (length <= C.maximumBytes) prepareImport(file, importId);
      else throw Error('Backup too large');
      return true;
    } catch (_) {
      native?.consumeTransfer?.(importId);
      toast(t('invalidBackup'));
      return false;
    }
  };
  window.importUnavailable=importId=>{
    if(activeImport===importId && sheet.open)return true;
    activeImport=importId;
    confirmAction(t('backupNotReady'),t('pendingBackup'),t('retryBackup'),()=>{
      activeImport=null;closeSheet();native.retryTransfer();
    });
    return true;
  };
  window.handleBack=()=>{if(sheet.open){closeSheet();return true;}if(tab!=='wheel'){changeTab('wheel');return true;}return false;};
  sheet.addEventListener('cancel',e=>{e.preventDefault();closeSheet();});
  sheet.addEventListener('close',()=>{if(loaded)render();});
  sheet.addEventListener('click',e=>{if(e.target===sheet){const b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeSheet();}});
  $('#settings').innerHTML=icon('settings');$('#settings').onclick=settings;
  if(!web)$('#reminder-shortcut').onclick=reminderDialog;
  $('.brand').onclick=e=>{e.preventDefault();changeTab('wheel');};
  function start(editable = true) {
    try {
      rawState=native?native.read():(localStorage.getItem('brujula-state-v1')||'');
      if(!editable) throw Error('This page is read-only. Close the other Brújula page, then reload to edit. If exclusive editing is unavailable in this browser, use the native app.');
      state=rawState?C.migrate(JSON.parse(rawState)):C.initial();
      state.locale = preferredLocale(rawState ? state.locale : null);
      if(!C.validate(state))throw Error('invalid stored data');
      loaded=true;preserveOriginal=C.byteLength(JSON.stringify(state))>C.maximumBytes;
      if(!rawState || (JSON.parse(rawState).version!==state.version && C.byteLength(JSON.stringify(state))<=C.maximumBytes))persist();
      render();
      if (!preserveOriginal && !dirty) {
        web?.auto?.initialize(rawState);
        native?.resumeAutomaticBackup?.();
      }
      if(C.byteLength(JSON.stringify(state))>C.maximumBytes){saveError='This existing data exceeds the 8 MB backup limit. Export the preserved recovery copy before using confirmed Clear data. Recovery copies may require manual recovery and are not ordinary restorable backups.';updateSaveStatus();}
    } catch(error) {
      loaded=false;
      state={locale:preferredLocale()};
      applyLanguage();
      $('#main').innerHTML='<div class="error-screen"><h1>Brújula</h1><p></p><button class="secondary" id="retry-load">'+t('retryLoad')+'</button>'+(rawState&&(native||web)?'<button class="secondary" id="recover">'+t('exportOriginal')+t('recoverySuffix')+'</button>':'')+(native?'<button class="secondary danger" id="reset-failed">'+t('clearData')+'</button>':'')+'</div>';
      $('#main p').textContent = (editable ? t('fatal') : localizeError(error.message)) + (rawState ? ' ' + t('recoveryWarning') : '');
      $('#retry-load').onclick=()=>location.reload();
      $('#settings').disabled=true;if(!web)$('#reminder-shortcut').disabled=true;
      if($('#recover'))$('#recover').onclick=()=>exportRecovery();
      if($('#reset-failed'))$('#reset-failed').onclick=()=>confirmAction(t('clearTitle'),t('clearCopy')+' '+t('clearExternal'),t('clearConfirm'),()=>{pendingReset=C.initial();native.resetData(C.serialize(pendingReset));},true);
    }
    native?.pageReady?.();
  }
  if (web?.auto) document.addEventListener('visibilitychange', () => {
    if (document.hidden && !web.hasConflict) web.auto.flush();
  });
  if(web?.ready)web.ready.then(start).catch(()=>start(false));else start();
})();
