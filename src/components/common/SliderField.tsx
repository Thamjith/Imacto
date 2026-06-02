import { useId } from "react"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"

interface SliderFieldProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  unit?: string
  help?: string
}

export function SliderField({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  unit = "%",
  help,
}: SliderFieldProps) {
  const sliderId = useId()
  const helpId = useId()

  return (
    <div>
      <div className="slider-head">
        <Label htmlFor={sliderId} className="k">
          {label}
        </Label>
        <span className="v" aria-live="off">
          {value}
          {unit}
        </span>
      </div>
      <Slider
        id={sliderId}
        min={min}
        max={max}
        value={[value]}
        onValueChange={(val) => onChange(Array.isArray(val) ? val[0] : val)}
        className="my-2"
        aria-valuetext={`${value}${unit}`}
        aria-describedby={help ? helpId : undefined}
      />
      {help ? (
        <div className="field-help" id={helpId}>
          {help}
        </div>
      ) : null}
    </div>
  )
}
