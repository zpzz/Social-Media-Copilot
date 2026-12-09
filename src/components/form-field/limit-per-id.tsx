import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ControllerProps, FieldPath, FieldValues } from "react-hook-form";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

/** 足够大，分页会在 has_more=false 时自然停住 */
export const LIMIT_ALL = 999999;

const PRESETS = [
    { label: "全部", value: LIMIT_ALL },
    { label: "100", value: 100 },
    { label: "500", value: 500 },
    { label: "1000", value: 1000 },
] as const;

export const LimitPerIdFormField = <
    TFieldValues extends FieldValues = FieldValues,
    TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>(props: Omit<ControllerProps<TFieldValues, TName>, "render"> & {
    label?: string
    description?: string
    /** 显示「全部/100/500…」快捷按钮，默认开启 */
    showPresets?: boolean
}) => {
    const { label, description, showPresets = true, ...restProps } = props;
    return (
        <FormField
            {...restProps}
            render={({ field }) => (
                <FormItem>
                    <div className="flex items-center justify-between">
                        <FormLabel>{label || "导出数量"}</FormLabel>
                        <FormDescription>{description}</FormDescription>
                    </div>
                    <FormControl>
                        <Input
                            type="number"
                            {...field}
                            value={field.value === LIMIT_ALL ? "" : field.value}
                            placeholder={field.value === LIMIT_ALL ? "全部" : undefined}
                            onChange={(e) => {
                                const v = e.target.value;
                                field.onChange(v === "" ? LIMIT_ALL : Number(v));
                            }}
                        />
                    </FormControl>
                    {showPresets && (
                        <div className="flex flex-wrap gap-2">
                            {PRESETS.map((preset) => (
                                <Button
                                    key={preset.label}
                                    type="button"
                                    size="sm"
                                    variant={field.value === preset.value ? "default" : "outline"}
                                    onClick={() => field.onChange(preset.value)}
                                >
                                    {preset.label}
                                </Button>
                            ))}
                        </div>
                    )}
                    <FormMessage />
                </FormItem>)}
        />)
}
