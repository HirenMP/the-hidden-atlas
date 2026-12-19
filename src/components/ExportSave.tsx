import { useState } from 'react'
import { SAVE_KEY } from '../game/save/saveManager'
import { exportSave } from '../game/save/exportSave'

export default function ExportSave({ original }: { original?: string }) {
  const [message, setMessage] = useState('')
  const download = () => {
    try {
      const raw = original ?? window.localStorage.getItem(SAVE_KEY)
      if (raw === null) {
        setMessage('No stored file was found.')
        return
      }
      const file = exportSave(raw)
      const url = URL.createObjectURL(new Blob([file.text], { type: 'application/octet-stream' }))
      const link = document.createElement('a')
      link.download = (original === undefined ? 'tideline-save' : 'tideline-original') + file.suffix
      link.href = url
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 30000)
      setMessage(file.damaged ? 'Damaged text saved as a JSON string. Decode once to recover the original UTF-16 text.' : 'Check your downloads for the save.')
    } catch {
      setMessage('Export unavailable. Check storage and download permissions.')
    }
  }
  return <>
    <button type="button" className="primary-button" onClick={download}>{original === undefined ? 'Export stored save' : 'Export original save'}</button>
    {message && <p role="status">{message}</p>}
  </>
}
