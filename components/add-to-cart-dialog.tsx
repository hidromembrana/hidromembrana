"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { Product } from "@/lib/products"
import { useQuoteCart } from "@/components/providers/quote-cart-provider"
import { LeadCaptureDialog } from "@/components/forms/lead-capture-dialog"
import { quantitySchema, geoSchema, weldingSchema, serviceSchema, maintenanceSchema } from "@/lib/schemas/cart-config-schema"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Info, Plus, ShoppingCart, Maximize2 } from "lucide-react"
import { DimensionFields } from "./dimension-fields"

interface AddToCartDialogProps {
    product: Product
    children?: React.ReactNode
    variant?: "default" | "icon"
}

const THICKNESS_OPTIONS = [
    { value: "1mm", label: "1.0 mm" },
    { value: "1.5mm", label: "1.5 mm" },
    { value: "2mm", label: "2.0 mm" },
]

export function AddToCartDialog({ product, children, variant = "default" }: AddToCartDialogProps) {
    const [open, setOpen] = useState(false)
    const [showImageZoom, setShowImageZoom] = useState(false)
    const [showLeadModal, setShowLeadModal] = useState(false)
    const { addItem, contactInfo } = useQuoteCart()
    const router = useRouter()

    const handleOpenChange = (isOpen: boolean) => {
        if (isOpen) {
            // Check if we have contact info
            if (!contactInfo.isSaved) {
                setShowLeadModal(true)
                return
            }
        }
        setOpen(isOpen)
    }

    const handleLeadSuccess = () => {
        setShowLeadModal(false)
        setOpen(true)
    }

    // Determine form type - ensure these values are always strings for comparison
    const productCategory = String(product.category || "")
    const productId = String(product.id || "")
    const isGeosynthetic = productCategory === "geomembrana" || productCategory === "geotextil"
    const hasThickness = productId === "geomembrana-hdpe" || productId === "instalacion-geomembranas"
    const isWelding = productId === "soldadura-hdpe"
    const isService = productCategory === "servicios"
    const isSimple = !isGeosynthetic && !isWelding && !isService

    // Initialize form with dynamic resolver
    const form = useForm<any>({
        resolver: zodResolver(
            isGeosynthetic ? geoSchema :
                isWelding ? weldingSchema :
                    isService ? maintenanceSchema :
                        quantitySchema
        ),
        defaultValues: {
            quantity: 1,
            // Geo defaults
            calculationMode: "dimensions",
            thickness: "1mm",
            length: "",
            width: "",
            height: "",
            anchorage: "",
            slope: "",
            squareMeters: "",
            // Welding defaults
            diameter: "",
            format: "",
            // Service defaults
            details: "",
        },
        mode: "onSubmit", // Only validate on submit, not on mount or change
        reValidateMode: "onSubmit", // Only revalidate on submit
    })

    const onSubmit = (values: any) => {
        // Transform values to QuoteItemConfig
        const config: any = {}

        if (isGeosynthetic) {
            config.calculationMode = values.calculationMode
            if (hasThickness) {
                config.thickness = values.thickness
            }
            if (values.calculationMode === "dimensions") {
                config.length = values.length
                config.width = values.width
                // height removed from config if not needed, or kept optional
                // config.height = values.height 
                config.anchorage = values.anchorage
                config.slope = values.slope
            }
            config.squareMeters = values.squareMeters
        } else if (isWelding) {
            config.diameter = values.diameter
            config.format = values.format
        } else if (isService) {
            config.details = values.details
        }

        addItem(product, config, values.quantity)
        toast.success("Producto agregado a la cotización", {
            action: {
                label: "Ver",
                onClick: () => router.push("/cotizar")
            }
        })
        setOpen(false)
        form.reset()
    }

    return (
        <>
            <LeadCaptureDialog
                open={showLeadModal}
                onOpenChange={setShowLeadModal}
                onSuccess={handleLeadSuccess}
            />

            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogTrigger asChild>
                    {children ? children : (
                        <Button
                            size={variant === "icon" ? "icon" : "default"}
                            variant="default"
                            className={variant === "icon"
                                ? "h-9 w-9 rounded-full bg-brand-blue text-white shadow-sm hover:bg-brand-blue/90 hover:scale-105 transition-all !cursor-pointer relative z-20"
                                : "w-full sm:w-auto"}
                        >
                            {variant === "icon" ? (
                                <Plus className="h-5 w-5" />
                            ) : (
                                <>Agregar <ShoppingCart className="ml-2 h-4 w-4" /></>
                            )}
                            <span className="sr-only">Agregar a cotización</span>
                        </Button>
                    )}
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Agregar a Cotización</DialogTitle>
                        <DialogDescription>
                            Configura los detalles para {product.title}
                        </DialogDescription>
                    </DialogHeader>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

                            {/* Common: Quantity (Hidden for Services & Geosynthetics) */}
                            {!isService && !isGeosynthetic && (
                                <FormField
                                    control={form.control}
                                    name="quantity"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Cantidad / Unidades</FormLabel>
                                            <FormControl>
                                                <Input type="number" min={1} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            )}

                            {/* Specifics: Geosynthetics */}
                            {isGeosynthetic && (
                                <div className="space-y-4">
                                    {hasThickness && (
                                        <FormField
                                            control={form.control}
                                            name="thickness"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Espesor (mm)</FormLabel>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Selecciona espesor" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {THICKNESS_OPTIONS.map((option) => (
                                                                <SelectItem key={option.value} value={option.value}>
                                                                    {option.label}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    )}

                                    <FormField
                                        control={form.control}
                                        name="calculationMode"
                                        render={({ field }) => (
                                            <FormItem className="space-y-3">
                                                <FormLabel>¿Cómo deseas ingresar las medidas?</FormLabel>
                                                <FormControl>
                                                    <RadioGroup
                                                        onValueChange={field.onChange}
                                                        defaultValue={field.value}
                                                        className="flex flex-col space-y-1"
                                                    >
                                                        <FormItem className="flex items-center space-x-3 space-y-0">
                                                            <FormControl>
                                                                <RadioGroupItem value="dimensions" />
                                                            </FormControl>
                                                            <FormLabel className="font-normal">
                                                                Calcular medidas (Largo, Ancho, etc.)
                                                            </FormLabel>
                                                        </FormItem>
                                                        <FormItem className="flex items-center space-x-3 space-y-0">
                                                            <FormControl>
                                                                <RadioGroupItem value="total" />
                                                            </FormControl>
                                                            <FormLabel className="font-normal">
                                                                Ya tengo los m² totales
                                                            </FormLabel>
                                                        </FormItem>
                                                    </RadioGroup>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    {/* Show DimensionFields if mode is 'dimensions' (default) OR if not HDPE (others might default to dimensions) */}
                                    {form.watch("calculationMode") === "dimensions" ? (
                                        <>
                                            <DimensionFields
                                                form={form}
                                                showHeight={false}
                                                showAnchorage
                                                showSquareMeters={false}
                                            />
                                            <div className="bg-muted/50 rounded-xl p-2 border flex flex-col items-center justify-center">
                                                <p className="text-xs font-medium mb-2 text-muted-foreground w-full text-left">
                                                    Guía de Referencia <span className="font-normal opacity-80">(Toca para ampliar)</span>
                                                </p>
                                                <div
                                                    className="relative w-full h-32 bg-white rounded-lg overflow-hidden border shadow-sm group cursor-zoom-in transition-all hover:border-brand-blue/50"
                                                    onClick={() => setShowImageZoom(true)}
                                                >
                                                    <img
                                                        src="/images/medidas-referencia.webp"
                                                        alt="Esquema de medidas"
                                                        className="object-contain w-full h-full p-1"
                                                    />
                                                    {/* Zoom icon - always visible, bottom right */}
                                                    <div className="absolute bottom-2 right-2 bg-white/90 rounded-full p-1.5 shadow-sm backdrop-blur-sm border transition-transform group-hover:scale-110">
                                                        <Maximize2 className="h-4 w-4 text-brand-blue" />
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        // Mode is 'total'
                                        <FormField
                                            control={form.control}
                                            name="squareMeters"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Total m²</FormLabel>
                                                    <FormControl>
                                                        <Input type="number" step="0.01" placeholder="Ej: 500" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    )}
                                </div>
                            )}

                            {/* Specifics: Welding */}
                            {isWelding && (
                                <div className="space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="diameter"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Diámetro</FormLabel>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Selecciona..." />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="4mm">4 mm</SelectItem>
                                                        <SelectItem value="5mm">5 mm</SelectItem>
                                                        <SelectItem value="6mm">6 mm</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="format"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Formato</FormLabel>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Selecciona..." />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="10kg">Rollo 10 Kg</SelectItem>
                                                        <SelectItem value="15kg">Rollo 15 Kg</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            )}

                            {/* Specifics: Services (Maintenance) */}
                            {isService && (
                                <div className="space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="details"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Detalles del Servicio</FormLabel>
                                                <FormControl>
                                                    <Textarea
                                                        placeholder="Describe tu problema o necesidad (ej: filtración en tranque, rotura en geomembrana, etc.)"
                                                        className="resize-none min-h-[100px]"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            )}

                            <DialogFooter className="mt-6">
                                <Button type="submit" className="w-full">
                                    Agregar al Proyecto
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* Reference Image Zoom Modal */}
            <Dialog open={showImageZoom} onOpenChange={setShowImageZoom}>
                <DialogContent className="max-w-4xl w-full p-0 overflow-hidden bg-transparent border-none shadow-none">
                    <DialogTitle className="sr-only">Guía de Referencia Ampliada</DialogTitle>
                    <div className="relative w-full h-auto bg-white rounded-lg overflow-hidden">
                        <img
                            src="/images/medidas-referencia.webp"
                            alt="Esquema de medidas detallado"
                            className="w-full h-auto object-contain"
                        />
                        <button
                            onClick={() => setShowImageZoom(false)}
                            className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1"
                        >
                            <Plus className="h-6 w-6 rotate-45" /> {/* Close icon using rotated Plus */}
                        </button>
                    </div>
                </DialogContent>
            </Dialog >
        </>
    )
}
