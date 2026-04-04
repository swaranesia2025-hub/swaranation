"use client"

import {
  DayFlag,
  DayPicker,
  SelectionState,
  UI,
  getDefaultClassNames,
  type DayPickerProps,
} from "react-day-picker"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: DayPickerProps) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        ...defaultClassNames,
        [UI.Root]: cn("w-fit", defaultClassNames[UI.Root]),
        [UI.Months]: cn(
          "relative flex flex-col gap-4 sm:flex-row",
          defaultClassNames[UI.Months]
        ),
        [UI.Month]: cn("space-y-4", defaultClassNames[UI.Month]),
        [UI.MonthCaption]: cn(
          "relative flex h-8 items-center justify-center",
          defaultClassNames[UI.MonthCaption]
        ),
        [UI.CaptionLabel]: cn(
          "text-sm font-medium",
          defaultClassNames[UI.CaptionLabel]
        ),
        [UI.Nav]: cn(
          "absolute z-10 inset-x-0 top-0 flex items-center justify-between",
          defaultClassNames[UI.Nav]
        ),
        [UI.PreviousMonthButton]: cn(
          buttonVariants({ variant: "outline" }),
          "h-7 w-7 bg-transparent p-0 opacity-70 hover:opacity-100",
          defaultClassNames[UI.PreviousMonthButton]
        ),
        [UI.NextMonthButton]: cn(
          buttonVariants({ variant: "outline" }),
          "h-7 w-7 bg-transparent p-0 opacity-70 hover:opacity-100",
          defaultClassNames[UI.NextMonthButton]
        ),
        [UI.MonthGrid]: cn("w-full border-collapse", defaultClassNames[UI.MonthGrid]),
        [UI.Weekdays]: cn("flex", defaultClassNames[UI.Weekdays]),
        [UI.Weekday]: cn(
          "w-9 text-[0.8rem] font-normal text-muted-foreground",
          defaultClassNames[UI.Weekday]
        ),
        [UI.Weeks]: cn("mt-2", defaultClassNames[UI.Weeks]),
        [UI.Week]: cn("mt-1 flex w-full", defaultClassNames[UI.Week]),
        [UI.Day]: cn(
          "h-9 w-9 p-0 text-center text-sm",
          defaultClassNames[UI.Day]
        ),
        [UI.DayButton]: cn(
          buttonVariants({ variant: "ghost" }),
          "h-9 w-9 p-0 font-normal",
          defaultClassNames[UI.DayButton]
        ),
        [SelectionState.selected]: cn(
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
          defaultClassNames[SelectionState.selected]
        ),
        [SelectionState.range_start]: cn(
          "rounded-l-md",
          defaultClassNames[SelectionState.range_start]
        ),
        [SelectionState.range_end]: cn(
          "rounded-r-md",
          defaultClassNames[SelectionState.range_end]
        ),
        [SelectionState.range_middle]: cn(
          "aria-selected:bg-accent aria-selected:text-accent-foreground",
          defaultClassNames[SelectionState.range_middle]
        ),
        [DayFlag.today]: cn(
          "bg-accent text-accent-foreground",
          defaultClassNames[DayFlag.today]
        ),
        [DayFlag.outside]: cn(
          "text-muted-foreground opacity-50",
          defaultClassNames[DayFlag.outside]
        ),
        [DayFlag.disabled]: cn(
          "text-muted-foreground opacity-40",
          defaultClassNames[DayFlag.disabled]
        ),
        [DayFlag.hidden]: cn("invisible", defaultClassNames[DayFlag.hidden]),
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: chevronClassName }) =>
          orientation === "left" ? (
            <ChevronLeftIcon className={cn("h-4 w-4", chevronClassName)} />
          ) : (
            <ChevronRightIcon className={cn("h-4 w-4", chevronClassName)} />
          ),
      }}
      {...props}
    />
  )
}

export { Calendar }