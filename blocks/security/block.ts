import { defineBlock, fields } from "@cmssy/react";
import Security from "./Security";

const text = (label: string) => fields.text({ label });
export const securityProps = {
  badge: text("Section label"),
  heading: fields.text({label:"Heading",required:true}),
  description: fields.textarea({label:"Introduction"}),
  status: text("Service status link"),
  statusUrl: fields.link({label:"Status page"}),
  updated: text("Last updated"),
  metrics: fields.repeater({ label:"Key facts", itemSchema:{
    value:text("Value"), label:text("Meaning"), anchor:text("Target section ID"),
  }}),
  replay: text("Replay animation"),
  toc: text("Navigation heading"),
  sections: fields.repeater({label:"Security topics",itemSchema:{
    title:fields.text({label:"Title",required:true}),
    anchor:fields.text({label:"Section ID (unique across topics)",required:true}),
    content:fields.textarea({label:"Description (blank line between paragraphs)"}),
    routes:fields.repeater({label:"Data flows",itemSchema:{
      kind:fields.select({label:"Flow",options:["data","media"]}),
      source:text("Source"), from:text("Source location"),
      channel:text("Connection label"),
      target:text("Destination"), to:text("Destination location"),
    }}),
    steps:fields.repeater({label:"Schedule",itemSchema:{
      kind:fields.select({label:"Illustration",options:["snapshot","vault","restore"]}),
      time:text("Frequency"),title:text("Operation"),detail:fields.textarea({label:"Action"}),
    }}),
    action:text("Resource label"),url:fields.link({label:"Resource link"}),
  }}),
  contact:text("Contact heading"),
  contactLabel:text("Contact action"),
  contactUrl:fields.link({label:"Contact page"}),
  related:text("Related documents heading"),
  links:fields.repeater({label:"Documents",itemSchema:{text:text("Label"),url:fields.link({label:"Page"})}}),
};

export const securityBlock = defineBlock({
  type:"security", label:"Security overview", category:"Content",
  props:securityProps, component:Security,
});
